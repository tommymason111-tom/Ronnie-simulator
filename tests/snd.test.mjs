// SEARCH AND DESTROY (js/snd.js, sndguns.js, sndfx.js, sndui.js, sndkit.js), on a fake clock (RS.sim) wherever it can be:
//   - maps: on the pub, Lidl and Lewis's, both spawns and both bomb sites are on the floor and joined up by real paths,
//     every pick-up is laid somewhere reachable, the teams are full (the map's size a side), the bots play a round on
//     their own (they shoot, someone gets hurt), no NaN anywhere and no new shader built by anything it draws (pick-ups,
//     every gun firing, the view model, the marks, the empties, guns on the floor, the bomb, the bang)
//   - fill: bots fill both teams to the map's size whatever the number of people (1, 2, 5, 11), teams kept even, bots
//     making way as people join and coming back as they leave, every bot's name tag with the robot icon
//   - guns: every gun fires (and hits), reloads (its own way: one tin at a time for the shotgun, the bolt for the
//     sniper), aims (zoomed, tighter), swaps with the sidearm, is dropped when its owner goes down and can be picked up;
//     fire modes (a burst is three), recoil kicks and comes back, damage tails off with range, heads and legs, walls
//     only the right guns get through, the reload taking the magazine out, the inspect, empties and marks left behind
//   - solo (a phone held upright, Lewis's): the SHOP opens every round (nine guns, your dinner money, what you can't
//     afford refused, a refund when you swap), FIRE shoots (ammo down, the bot hit, hit marker, a kill in the feed,
//     headshots do more); health (no armour), where a hit came from, the low health red edge; RELOAD (the button, the
//     empty *click* reloading by itself, nothing in reserve), the ammo HUD; the two pick-ups (and an older host's other
//     kinds kept in their places, never taken); PLANT (held, at a
//     site) with the beeping getting faster, a dropped bomb picked up, DEFUSE, the bomb going off (everyone near it out),
//     a wipe, time running out, half time, the money each round, the match ending with the receipt; the scoreboard (held)
//     with kills, deaths and an assist; the phone's text never on other text and every button on screen and pressable
//     (the shop, HUD, the scoreboard, watching), and on its side too
//   - pc: the keys (the shop's numbers, R reload, F fire, Q swap, X fire mode, T inspect, TAB the scoreboard, E plant
//     held), the mouse firing and aiming (right button), the shop and HUD fit
//   - quest (an emulated headset): the shop on a panel (pointer and trigger), the gun on the right controller, the
//     trigger fires, A reloads, X swaps, the left hand on the front holds it with both, the wrist box has health and ammo
//   - mp: two real games in a room: the same full teams on both, a guest's buy and shots and hits reach the host and come
//     back, the host's hit on the guest, a guest's pick-up, a guest taking a gun off the floor, the attacker plants and
//     the defender defuses (both games see it and the score), the next round's shop, the bots drawn on the guest, the
//     match end and the guest's own receipt
//   - fakes: the developer test room's fake players fill seats (bots make up the rest), buy guns, walk, shoot, plant
// SND_ONLY=maps,fill,guns,solo,teams,phone2,pc,quest,mp,fakes (default all; teams: just the phone's PICKING TEAMS / shop / spectate / site / bang, also in solo), PLACES=pub,shop,garden (for maps)
import fs from 'fs';
import { launch, newPage, startGame, sleep, checker, everybodyDrawn } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';

const TXT = fs.readFileSync(new URL('./lib/textcheck.js', import.meta.url), 'utf8'), BTN = fs.readFileSync(new URL('./lib/btncheck.js', import.meta.url), 'utf8');
const ONLY = (process.env.SND_ONLY || 'maps,fill,guns,solo,end,phone2,pc,ipad,quest,mp,fakes').split(','), PLACES = (process.env.PLACES || 'pub,shop,garden').split(',');
const on = (k) => ONLY.includes(k);
const GUN_IDS = ['ketchup', 'brown', 'mustard', 'cheese', 'beans', 'monstor', 'baguette', 'sausage', 'gravy', 'scotch', 'rpg', 'flamer', 'xbow'];

// (in the page) little helpers on window.T: step the clock, aim, stand somewhere, press a button
const HELP = () => {
  window.T = {
    s: () => RS.director.snd,
    step: (secs, dt = 1 / 30) => { for (let t = 0; t < secs; t += dt) RS.sim(dt); },
    stand: (x, z) => { const s = RS.director.snd; s.pinAt = null; s.respawnAt(x, z); RS.sim(1 / 30); s.pinAt = null; s.respawnAt(x, z); },
    aim: (x, y, z) => { const P = RS.player, h = P.head; P.flatYaw = Math.atan2(-(x - h.x), -(z - h.z)) - P.rig.rotation.y; P.flatPitch = Math.atan2(y - h.y, Math.hypot(x - h.x, z - h.z)); RS.sim(1 / 60); P.flatYaw = Math.atan2(-(x - h.x), -(z - h.z)) - P.rig.rotation.y; P.flatPitch = Math.atan2(y - RS.player.head.y, Math.hypot(x - h.x, z - h.z)); RS.player.camera.updateMatrixWorld(true); },
    press: (sel, up = true) => { const e = document.querySelector(sel); if (!e) return false; e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7, isPrimary: true })); if (up) e.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7 })); return true; },
    release: (sel) => { const e = document.querySelector(sel); e && e.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7 })); },
    // a free spot n metres away that I can see (no wall between): the way I'm looking if it's clear, otherwise round about
    // (none: straight ahead, seen or not; strict: null. Stood where a bot fell, in a corner of the garden, there was none
    // round about at 6m, and the bot put straight ahead behind a hedge: no shot reached it, now and then)
    // (room: and open ground that far past it, and the two metres before it, a body's width either side: a bot stood there
    // runs at me and is shot, and falls back the way the shot went. "Straight ahead, seen or not" was now and then a spot
    // inside the garden's house, the bot run out through its doorway: shot, it fell back against the door's frame and
    // stayed there, one game in six, whoever's hands were whose)
    open: (c, room) => { const s = RS.director.snd, P = RS.player.head, Th = RS.THREE, L = Math.hypot(c[0] - P.x, c[1] - P.z), dx = (c[0] - P.x) / L, dz = (c[1] - P.z) / L;
      for (const o of [-0.45, 0, 0.45]) for (const y of [0.35, 1.1]) { const x = c[0] - dz * o, z = c[1] + dx * o, a = new Th.Vector3(x - dx * 2.2, s.floor(x - dx * 2.2, z - dz * 2.2) + y, z - dz * 2.2), b = new Th.Vector3(x + dx * (room + 0.2), s.floor(x, z) + y, z + dz * (room + 0.2));
        if (Math.abs(a.y - b.y) > 0.3 || !s.canSee(a, b)) return false; } return true; },
    clear: (n, strict, room = 0) => { const s = RS.director.snd, P = RS.player, nav = RS.room.nav, Th = RS.THREE, yaw0 = Math.atan2(-P.fwd.x, -P.fwd.z);
      if (room) { for (const m of [n, n - 1, n + 1, n - 2]) for (let k = 0; k < 24; k++) { const a = yaw0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.26, x = P.head.x - Math.sin(a) * m, z = P.head.z - Math.cos(a) * m, q = nav.nearestFree(x, z); if (q < 0) continue; const c = nav.center(q), d = Math.hypot(c.x - P.head.x, c.y - P.head.z);
          if (d < m * 0.85 || d > m * 1.15) continue; const A = new Th.Vector3(P.head.x, P.head.y, P.head.z), Bv = new Th.Vector3(c.x, s.floor(c.x, c.y) + 1.1, c.y), lo = (q) => new Th.Vector3(q.x, s.floor(q.x, q.z) + 0.35, q.z);
          if (s.canSee(A, lo(Bv)) && s.canSee(lo(A), lo(Bv)) && s.canSee(A, Bv) && s.glassOn(A, Bv.clone().sub(A).normalize(), A.distanceTo(Bv)) < 0 && T.open([c.x, c.y], room)) return [c.x, c.y]; } return strict ? null : T.clear(n); }
      for (let k = 0; k < 24; k++) { const a = yaw0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.26, x = P.head.x - Math.sin(a) * n, z = P.head.z - Math.cos(a) * n, q = nav.nearestFree(x, z); if (q < 0) continue; const c = nav.center(q);
        if (Math.hypot(c.x - P.head.x, c.y - P.head.z) < n * 0.7) continue; const A = new Th.Vector3(P.head.x, P.head.y, P.head.z), Bv = new Th.Vector3(c.x, s.floor(c.x, c.y) + 1.1, c.y);
          const lo = (q) => new Th.Vector3(q.x, s.floor(q.x, q.z) + 0.35, q.z); if (!s.canSee(A, lo(Bv)) || !s.canSee(lo(A), lo(Bv))) continue;      // (all of them in sight: not behind a low wall or a hedge)
          if (s.canSee(A, Bv) && s.glassOn(A, Bv.clone().sub(A).normalize(), A.distanceTo(Bv)) < 0) return [c.x, c.y]; } return strict ? null : T.ahead(n); },
    ahead: (n) => { const P = RS.player, nav = RS.room.nav, f = P.fwd; const x = P.head.x + f.x / Math.hypot(f.x, f.z) * n, z = P.head.z + f.z / Math.hypot(f.x, f.z) * n; const k = nav.nearestFree(x, z), c = nav.center(k); return [c.x, c.y]; },
    enemies: () => { const s = RS.director.snd, me = s.mine(); return [...s.F.values()].filter(f => f.team !== me.team && f.alive); },
    mates: () => { const s = RS.director.snd, me = s.mine(); return [...s.F.values()].filter(f => f.team === me.team && f.alive && f.id !== s.me); },
    // an enemy bot stood still n metres in front of me, my aim on it (at y below its head)
    target: (n = 6, dy = 0.5, room = 0) => { const s = RS.director.snd, e = T.enemies().find(f => f.bot); if (!e) return null; const e0 = T.enemies().find(f => f.bot); for (const m of [...T.mates(), ...T.enemies()]) { if (e0 && m.id === e0.id) continue; const mb = s.bots && s.bots.get(m.id); if (mb && Math.abs(mb.x) < 100) mb.x += 200; }      /* (everyone but the target out of the line of fire: a shot stops at the first one) */ const b = s.bots.get(e.id); T.home = T.home || [RS.player.head.x, RS.player.head.z];
      let at = T.clear(n, true, room); if (!at && room) for (const q of [T.home, s.M.def, s.M.A, s.M.B, s.M.att]) { T.stand(q[0], q[1]); if ((at = T.clear(n, true, room))) break; }      /* (no open ground from here: from where the first one was, then each end of the map and each bomb site) */
      if (!at) { T.stand(T.home[0], T.home[1]); at = T.clear(n); }      /* (nowhere in sight from here: back where the first one was, in the open) */ b.x = at[0]; b.z = at[1]; e.hp = 100; e.ar = 0; RS.sim(1 / 30); const h = s.headOf(e.id, new RS.THREE.Vector3()); T.aim(h.x, h.y - dy, h.z); return e; },
    clearPops: () => { RS.opening.cut(); for (const id of ['sd-pop', 'sd-kill', 'sd-count']) { const e = document.getElementById(id); if (e) e.className = ''; } for (const e of document.querySelectorAll('.banner, #banner')) e.style.display = 'none'; },
    rich: () => { const s = RS.director.snd; s.cash[s.me] = 9000; if (s.H) s.H.cash[s.me] = 9000; },
  };
};
const ev = (p, f, a) => p.evaluate(f, a);
const textProblems = async (p, scope) => { await p.evaluate(TXT); return (await p.evaluate((s) => window.__textCheck(s ? document.querySelector(s) : null), scope)).filter(o => o.kind === 'text on text' || o.kind === 'off the side of the screen' || o.kind === 'cut off'); };
const btnProblems = async (p, scope) => { await p.evaluate(BTN); return p.evaluate((s) => window.__btnCheck(s), scope); };
// into a solo game of Search & Destroy, the clock in the test's hands, at the first round's shop
async function soloGame(b, { place = 'garden', width = 390, height = 844, mobile = true } = {}) {
  const p = await newPage(b, { width, height, mobile });
  await startGame(p, { place, mode: 'snd' }); await ev(p, HELP);
  await ev(p, () => { RS.renderer.setAnimationLoop(null); const s = T.s(); s.startT = 0; for (let i = 0; i < 200 && !(s.phase === 'buy' && s.pickOpen); i++) RS.sim(1 / 30); s.botsIn(99); });      // (the bots come in one at a time behind the shop: all here now)
  return p;
}
// (a poll that does something each time round: re-standing on a spot while the network catches up, say)
async function until(p, f, arg, { timeout = 60000, every = 600 } = {}) { const t0 = Date.now(); for (;;) { const v = await p.evaluate(f, arg).catch(() => null); if (v) return v; if (Date.now() - t0 > timeout) return null; await sleep(every); } }


// (in the page) play the match to the end on the fake clock: every round won by whoever's attacking
const TO_END = () => { const s = T.s(); for (let r = 0; r < 40 && s.phase !== 'over'; r++) { T.step(1, 1 / 10); if (s.phase === 'buy') { s.closePicker(); s.H.ends = s.clock; T.step(0.2); } if (s.phase === 'live') { s.hostBomb({ st: 'dropped', p: [s.M.A[0], s.M.A[1]] }); s.hostEnd(s.att, 'wiped'); } if (s.phase === 'post') { s.H.nextAt = s.clock; T.step(0.2); } } return s.phase; };
// (in the page) what's showing at the match end: the end screen, its buttons, the live HUD (should all be gone)
const END_SEEN = () => { const vis = (sel) => { const e = document.querySelector(sel); if (!e) return false; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0; };
  const inside = (sel) => { const e = document.querySelector(sel); if (!e) return false; const r = e.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5; };
  const er = (document.querySelector('#sd-end') || document.body).getBoundingClientRect(); return { endR: [er.left, er.top, er.right, er.bottom].map(Math.round), end: vis('#sd-end'), endIn: inside('#sd-end'), rows: document.querySelectorAll('#sd-end tr.R, #sd-end tr.B').length, again: vis('#sd-end .again'), leave: vis('#sd-end .leave'), leaveTxt: (document.querySelector('#sd-end .leave') || {}).textContent, againIn: inside('#sd-end .again'), leaveIn: inside('#sd-end .leave'),
    hud: ['#sd-top', '#sd-ui', '#sd-feed', '#sd-cross', '#sd-pop', '#sd-kill', '#rs-words', '#sd-board', '#sd-prog'].filter(vis), over: vis('#over'), F: T.s().F.size, gameover: document.body.classList.contains('gameover') }; };
export default async function () {
  const C = checker('snd'), b = await launch();
  try {
    if (on('maps')) for (const place of PLACES) await maps(b, place, C);
    if (on('fill')) await fill(b, C);
    if (on('guns')) await guns(b, C);
    if (on('solo') || on('teams')) await teamPick(b, C);
    if (on('solo')) { await helpNoFood(b, C); await solo(b, C); }
    if (on('end')) await ending(b, C);
    if (on('phone2')) await phoneSide(b, C);
    if (on('pc')) await pc(b, C);
    if (on('ipad')) for (const sz of (process.env.IPADS || '390x844,1180x820,820x1180').split(',')) await ipad(b, C, ...sz.split('x').map(Number));
    if (on('quest')) await quest(b, C);
  } finally { await b.close(); }
  if (on('mp')) await mp(C);
  if (on('fakes')) await fakes(C);
  return C.fails;
}

// ------------------------------------------------------------------ the maps
async function maps(b, place, C) {
  const p = await soloGame(b, { place, width: 640, height: 400, mobile: false });
  try {
    const r = await ev(p, async () => {
      const s = T.s(), nav = RS.room.nav, M = s.M, out = { bad: [], paths: {} }, cp = await import('./js/levels/carpark.js');
      { const sp = s.roundMsg.sp[s.me], h = RS.player.head; out.atStart = Math.hypot(h.x - sp[0], h.z - sp[1]) < 1.5 ? true : [+h.x.toFixed(2), +h.z.toFixed(2), sp]; }      // (me at my spot, not the level's own start: the pub door)
      if (RS.room.placeId === 'pub') out.attOut = s.roundMsg.as === 'att2' ? [] : s.roundMsg.list.filter(e => e[3] === s.att).map(e => s.roundMsg.sp[e[0]]).filter(v => !cp.inCarPark(v[0], v[1]) || RS.room.indoors(v[0], v[1]));      // (or the round's at the restaurant: checked below)
      const free = (x, z) => { const k = nav.nearestFree(x, z), c = nav.center(k); return Math.hypot(c.x - x, c.y - z) < 0.5; };
      for (const k of ['att', 'att2', 'def', 'A', 'B']) if (M[k] && !free(M[k][0], M[k][1])) out.bad.push(k + ' is off the floor');
      for (const a of ['att', 'att2', 'def'].filter(k => M[k])) for (const L of ['A', 'B']) { const pa = nav.path(M[a][0], M[a][1], M[L][0], M[L][1]); out.paths[a + L] = !!pa; }
      { const lab = new Int32Array(nav.free.length).fill(-1), sizes = []; const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
        for (let s0 = 0; s0 < lab.length; s0++) { if (!nav.free[s0] || lab[s0] >= 0) continue; const id = sizes.length, q = [s0]; lab[s0] = id; let n = 0;
          while (q.length) { const k = q.pop(), ki = k % nav.nx, kj = (k - ki) / nav.nx; n++;
            for (const [di, dj] of dirs) { const i = ki + di, j = kj + dj; if (i < 0 || j < 0 || i >= nav.nx || j >= nav.nz) continue; const m = j * nav.nx + i;
              if (!nav.free[m] || lab[m] >= 0 || (di && dj && (!nav.free[kj * nav.nx + i] || !nav.free[j * nav.nx + ki]))) continue; lab[m] = id; q.push(m); } }
          sizes.push(n); }
        const comp = (x, z) => lab[nav.nearestFree(x, z)], main = comp(M.att[0], M.att[1]);
        out.apart = ['att2', 'def', 'A', 'B'].filter(k => M[k] && comp(M[k][0], M[k][1]) !== main);      // (a spawn or site in a patch cut off from the attackers' spawn)
        out.patches = sizes.map((n, id) => [id, n]).filter(([id, n]) => id !== main && n >= 4).length; out.patchCells = sizes.reduce((a, n, id) => a + (id !== main ? n : 0), 0); out.mainCells = sizes[main]; }
      out.pk = s.pk.length; out.pkBad = s.pk.filter(q => !free(q.x, q.z) || !nav.path(M.att[0], M.att[1], q.x, q.z)).length; out.kinds = [...new Set(s.pk.map(q => q.k))].sort().join(',');
      out.spawnsBad = Object.entries(s.roundMsg.sp).filter(([, v]) => !free(v[0], v[1])).map(([k]) => k);
      out.teams = [...s.F.values()].map(f => f.team).join(''); out.size = M.team; out.props = s.grp.children.filter(o => /site props|beacon/.test(o.name)).length; out.decals = s.grp.children.filter(o => /^sd site [AB]$/.test(o.name)).length;
      return out; });
    C.ok(!r.bad.length, `${place}: ${r.bad.join(', ')}`);
    C.ok(Object.values(r.paths).every(Boolean), `${place}: no path between a spawn and a site: ${JSON.stringify(r.paths)}`);
    C.ok(!r.apart.length, `${place}: a spawn or bomb site is in a patch of floor the attackers can't walk to: ${r.apart.join(', ')}`);
    C.ok(r.patches === 0, `${place}: ${r.patches} cut-off patches of walkable floor in the nav grid (${r.patchCells} cells; the main floor ${r.mainCells}): bots aim for cells they can't reach`);
    C.ok(r.pk >= 8 && r.pkBad === 0 && r.kinds === 'ammo,burger', `${place}: pick-ups: ${r.pk} laid, ${r.pkBad} off the floor or out of reach, kinds ${r.kinds} (only ammo boxes and health kits)`);
    C.ok(r.atStart === true, `${place}: I didn't start at my team's spot: ${JSON.stringify(r.atStart)}`);
    if (place === 'pub') C.ok(r.attOut && !r.attOut.length, `pub: attackers not out in the car park: ${JSON.stringify(r.attOut)}`);
    // the pub's other attackers' start: the back of the restaurant. A round there (the host's pick): every attacker starts
    // in the restaurant, nobody on top of anybody, the minimap shows it, and the bots get out of it to the sites
    if (place === 'pub') { const rs = await ev(p, async () => { const s = T.s(), M = s.M, rest = await import('./js/levels/oysterRestaurant.js'), r0 = Math.random;
        Math.random = () => 0.1; try { s.hostRound(); } finally { Math.random = r0; } T.step(0.2);
        const sp = s.roundMsg.sp, att = s.roundMsg.list.filter(e => e[3] === s.att).map(e => sp[e[0]]), all = Object.values(sp), near = [];
        for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (Math.hypot(all[i][0] - all[j][0], all[i][1] - all[j][1]) < 0.7) near.push([all[i], all[j]]);
        const marks = s.mapMarks().filter(m => m.k === 'spawn').map(m => m.t);
        s.closePicker(); s.H.ends = s.clock; s.mine().alive = false; let out = 0; for (let k = 0; k < 15; k++) { T.step(1, 1 / 20); out = Math.max(out, [...s.bots.values()].filter(b => s.F.get(b.id).team === s.att && !rest.inRestaurant(b.x, b.z)).length); }
        return { as: s.roundMsg.as, n: att.length, inRest: att.filter(v => rest.inRestaurant(v[0], v[1])).length, near: near.slice(0, 2), marks, out, name: M.spawnNames.att2 }; });
      C.ok(rs.as === 'att2' && rs.n >= 5 && rs.inRest === rs.n, `pub: a round at the back of the restaurant didn't start the attackers there: ${JSON.stringify(rs)}`);
      C.ok(!rs.near.length, `pub: spawns on top of each other: ${JSON.stringify(rs.near)}`);
      C.ok(rs.marks.includes('THE BACK OF THE RESTAURANT') && rs.name === 'THE BACK OF THE RESTAURANT', `pub: the minimap doesn't show the restaurant spawn: ${JSON.stringify(rs.marks)}`);
      C.ok(rs.out >= 3, `pub: the attacking bots never got out of the restaurant (${rs.out} out)`); }
    C.ok(!r.spawnsBad.length, `${place}: spawns off the floor: ${r.spawnsBad.join(', ')}`);
    C.ok(r.teams.length === r.size * 2 && (r.teams.match(/R/g) || []).length === r.size, `${place}: solo teams aren't full (${r.size} a side): ${r.teams}`);
    C.ok(r.props === 0 && r.decals === 2, `${place}: the bomb sites aren't just their two floor circles (no props, no beacons): ${r.props} props, ${r.decals} circles`);
    // the pub's pillars (the one with the fruit machine by the bar, and the rest) and its TV walls: nobody gets hit through them
    if (place === 'pub') { const wb = await ev(p, () => { const s = T.s(), Th = RS.THREE, me = s.mine(), out = [], e = T.enemies().find(f => f.bot); s.botsFrozen = true; if (!e) return ['no bot'];
      const pairs = [], pil = RS.room.colliders.filter(c => Math.abs(c.max.x - c.min.x - 0.56) < 0.02 && Math.abs(c.max.z - c.min.z - 0.56) < 0.02 && c.max.y - c.min.y > 2);
      // both ends of each line where someone can stand (a half wall can run on a pillar's centre line: stood in it, I'd be put somewhere else); the line still crosses the pillar
      for (const c of pil) { const cx = (c.min.x + c.max.x) / 2, cz = (c.min.z + c.max.z) / 2; for (const [dx, dz] of [[1, 0], [0, 1], [0.7, 0.7]]) { const tries = [];
        for (const o of [0, 0.15, -0.15]) for (const d of [1.6, 1.3, 2]) { const ox = -dz * o, oz = dx * o; tries.push([cx + ox - dx * d, cz + oz - dz * d, cx + ox + dx * d, cz + oz + dz * d]); }
        pairs.push(['pillar ' + cx.toFixed(1), tries]); } }
      for (const t of (RS.room.tvs || []).filter(t => Math.abs(t.n.z) > 0.9)) pairs.push(['tv wall ' + t.c.x.toFixed(1), [[t.c.x + t.n.x * 1.4, t.c.z + t.n.z * 1.4, t.c.x - t.n.x * 1.6, t.c.z - t.n.z * 1.6]]]);
      const b = s.bots.get(e.id), G = s.curG();
      for (const [name, tries] of pairs) { let ax, az, bx, bz, ok = false; for (const t of tries) { [ax, az, bx, bz] = t; const at = (x, z) => { T.stand(x, z); return Math.hypot(RS.player.head.x - x, RS.player.head.z - z) < 0.15; }; if (at(bx, bz) && at(ax, az)) { ok = true; break; } }
        if (!ok) { out.push(name + ': nowhere to stand either side (' + tries.length + ' tried, ' + [RS.player.head.x, RS.player.head.z].map(v => v.toFixed(2)) + ')'); continue; } b.x = bx; b.z = bz; b.alive = true; e.alive = true; e.hp = 150; me.alive = true; me.hp = 150; me.ar = 0; T.step(0.1);
        const h = s.headOf(e.id, new Th.Vector3()), P = RS.player.head, dir = new Th.Vector3(h.x - P.x, h.y - 0.4 - P.y, h.z - P.z), L = dir.length(); dir.normalize();
        const tr = s.trace(P.clone(), dir, L + 1, G); if (tr.hit) out.push(name + ': my shot hit (' + [ax, az, bx, bz].map(v => v.toFixed(2)) + ')');
        b.yaw = Math.atan2(-(P.x - b.x), -(P.z - b.z)); b.target = s.me; b.skill = 1; for (let i = 0; i < 20; i++) { b.mag = 30; s.botFire(b, s.F.get(e.id), s.curG(), new Th.Vector3(P.x, P.y, P.z), L); }
        s.H.hits = {}; s.load(e.id).P = 'monstor'; s.hostHit(e.id, { v: s.me, d: 10, g: 'monstor', z: 0 }); T.step(0.1); if (me.hp < 150) out.push(name + ': I was hit (' + me.hp + ')'); }
      s.botsFrozen = false; me.hp = 150; return out.length ? out : ['ok ' + pairs.length]; });
      C.ok(/^ok \d+/.test(wb[0]) && +wb[0].split(' ')[1] >= 12, `pub: shots through the pillars or the TV walls: ${JSON.stringify(wb)}`); }
    // the bots play: 40 seconds of a round with me stood out of the way
    const play = await ev(p, () => { const s = T.s(); s.closePicker(); s.H.ends = s.clock; RS.sim(1 / 30); const me = s.mine(); me.alive = false;      // (I'm sat out: the bots fight it out)
      let shots = 0, hurt = 0, moved = 0; const rs = s.remoteShot.bind(s), dm = s.damaged.bind(s); s.remoteShot = (id, m) => { shots++; rs(id, m); }; s.damaged = (m) => { hurt++; dm(m); };
      for (let k = 0; k < 20; k++) { T.step(2, 1 / 20); if (s.phase === 'live') moved = Math.max(moved, [...s.bots.values()].filter(b => { const sp = s.roundMsg.sp[b.id]; return sp && Math.hypot(b.x - sp[0], b.z - sp[1]) > 2; }).length); if (s.phase === 'buy') { s.closePicker(); s.H.ends = s.clock; s.mine().alive = false; } }
      const nan = []; RS.scene.traverse(o => { if (o.position && !(isFinite(o.position.x) && isFinite(o.position.y) && isFinite(o.position.z))) nan.push(o.name || o.type); });
      return { shots, hurt, moved, nan: nan.slice(0, 4), phase: s.phase, round: s.round, sc: s.sc, bomb: s.bomb.st, drops: s.drops.size, marks: s.markM.count }; });
    C.ok(play.moved >= 3, `${place}: the bots didn't go anywhere: ${JSON.stringify(play)}`);
    C.ok(play.shots > 0 && play.hurt > 0, `${place}: the bots never fought: ${JSON.stringify(play)}`);
    C.ok(!play.nan.length, `${place}: NaN positions: ${play.nan.join(', ')}`);
    // nothing it draws builds a shader mid-game
    await p.waitForFunction(() => window.__shaderWarm, null, { timeout: 240000 }).catch(() => {});
    const sh = await ev(p, () => { const s = T.s(), R = RS.renderer, Th = RS.THREE, cam = new Th.PerspectiveCamera(70, 1.6, 0.05, 80);
      const look = (x, y, z, tx, ty, tz) => { cam.position.set(x, y, z); cam.lookAt(tx, ty, tz); cam.updateMatrixWorld(); R.render(RS.scene, cam); };
      const h = RS.player.head; look(h.x, 1.6, h.z, h.x + 1, 1.2, h.z + 1); R.render(RS.scene, RS.player.camera); const n0 = R.info.programs.length;
      // every pick-up, the bomb carried, dropped, planted and going off, the site markers, tracers, guns in hands
      const me = s.mine(); me.alive = true; s.H.ends = s.clock + 100; if (s.phase !== 'live') { s.phase = 'live'; }
      for (const q of s.pk) { q.on = true; look(q.x + 1.5, 1.3, q.z + 1.5, q.x, 0.4, q.z); }
      for (const L of ['A', 'B']) look(s.M[L][0] + 3, 2, s.M[L][1] + 3, s.M[L][0], 0, s.M[L][1]);
      s.hostBomb({ st: 'dropped', p: [s.M.A[0], s.M.A[1]] }); RS.sim(1 / 30); look(s.M.A[0] + 2, 1.5, s.M.A[1] + 2, s.M.A[0], 0, s.M.A[1]);
      s.hostBomb({ st: 'planted', id: 'bot0', p: [s.M.A[0], s.M.A[1]], s: 'A', left: 40 }); RS.sim(1 / 30); look(s.M.A[0] + 2, 1.5, s.M.A[1] + 2, s.M.A[0], 0, s.M.A[1]);
      for (const G of ['ketchup', 'brown', 'mustard', 'cheese', 'beans', 'monstor', 'baguette', 'sausage', 'gravy']) { s.loadGun(G); s.my.mag = 5; s.my.nextShot = 0; s.my.spin = 1; s.my.cyc = null; s.fire(); RS.sim(1 / 30); R.render(RS.scene, RS.player.camera); s.my.ads = true; T.step(0.4); R.render(RS.scene, RS.player.camera); s.my.ads = false; s.doReload(); T.step(0.6); R.render(RS.scene, RS.player.camera); s.my.rl = null; s.my.reloadEnd = 0;
        s.hostDrop(G, h.x + 1, h.z + 1); RS.sim(1 / 30); look(h.x + 2, 1.4, h.z + 2, h.x + 1, 0.1, h.z + 1); }
      s.bomb.st = 'planted'; s.explode(); T.step(0.1); look(s.M.A[0] + 4, 2, s.M.A[1] + 4, s.M.A[0], 0.5, s.M.A[1]);
      for (const [id] of s.puppets) { const q = s.headOf(id, new Th.Vector3()); if (q) look(q.x + 2, 1.6, q.z + 2, q.x, 1.2, q.z); }
      s.showBoard(true); R.render(RS.scene, RS.player.camera); s.showBoard(false);
      return { built: R.info.programs.length - n0, warm: !!window.__shaderWarm }; });
    C.ok(sh.built === 0, `${place}: ${sh.built} shaders built during play (each a stutter)`);
    C.ok(!p.errors.length, `${place}: page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | '));
    const cr = p.crashes.filter(c => !['start', 'hang'].includes(c.k)); C.ok(!cr.length, `${place}: crash reports: ` + cr.slice(0, 2).map(c => JSON.stringify(c).slice(0, 200)).join(' | '));
    console.log(`  maps ${place}: ${r.pk} pick-ups (${r.kinds}), teams ${r.teams}, bots: ${JSON.stringify(play)}, ${sh.built} shaders built in play`);
  } catch (e) { C.ok(false, `maps ${place}: ${e.message.slice(0, 300)}`); }
  await p.context().close();
}

// ------------------------------------------------------------------ full teams: bots fill the rest
async function fill(b, C) {
  const p = await soloGame(b, { place: 'pub', width: 640, height: 400, mobile: false });
  try {
    const r = await ev(p, () => { const s = T.s(), out = {}, CH = ['lewis', 'noah', 'chloe', 'harry', 'oliver', 'dylan', 'connor', 'ethan', 'ian', 'alfie', 'ben', 'joe'];
      const people = (ids) => ids.map((id, i) => ({ id, name: 'P' + id, char: CH[i % CH.length] }));
      const count = () => { if (s.botsIn) s.botsIn(99); const F = [...s.F.values()], t = (x) => F.filter(f => f.team === x), hum = F.filter(f => !f.bot), bots = F.filter(f => f.bot);
        return { R: t('R').length, B: t('B').length, hR: t('R').filter(f => !f.bot).length, hB: t('B').filter(f => !f.bot).length, bots: bots.length, people: hum.length, tags: bots.every(f => /^\uE027 /.test(f.name)), chars: new Set(F.map(f => f.char)).size === F.length, puppets: s.puppets.size }; };
      for (const n of [1, 2, 5, 11, 17, 20]) { const ids = ['me', ...Array.from({ length: n - 1 }, (_, i) => 'p' + (i + 1))]; s.roster = () => people(ids); s.H = null; s.phase = 'wait'; s.hostStart(); out[n] = count(); }
      // between rounds: two of us, then five more join, then four leave (all from one side: the teams are evened up)
      let ids = ['me', 'p1']; s.roster = () => people(ids); s.H = null; s.phase = 'wait'; s.hostStart(); out.two = count();
      ids = ['me', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6']; s.hostRound(); out.seven = count();
      const red = ids.filter(id => s.H.team[id] === s.H.team.me && id !== 'me'), blue = ids.filter(id => s.H.team[id] !== s.H.team.me);
      ids = ['me', ...red.slice(0, 0), ...blue.slice(0, 1), ...red.slice(red.length)]; ids = ['me', ...blue.slice(0, 2)]; s.hostRound(); out.three = count();
      // someone leaving mid-round is out of it; the next round a bot's back in their place
      ids = ['me', ...blue.slice(0, 2)]; s.H.ends = s.clock; RS.sim(1 / 30); const gone = blue[1]; s.hostLeft(gone); out.leftOut = !s.F.get(gone).alive; ids = ['me', blue[0]]; s.hostRound(); out.two2 = count();
      return out; });
    for (const n of [1, 2, 5, 11, 17, 20]) { const c = r[n], size = Math.max(5, Math.ceil(n / 2));      // (17 and 20: a room of 20 had only its first 16 dealt in, 2.31.304) C.ok(c.R === size && c.B === size && c.people === n && Math.abs(c.hR - c.hB) <= 1, `fill: ${n} ${n > 1 ? 'people' : 'person'}: teams aren't ${size} a side with the people split evenly: ${JSON.stringify(c)}`);
      C.ok(c.bots === size * 2 - n && c.tags && (c.chars || n > 11), `fill: ${n}: ${c.bots} bots (wanted ${size * 2 - n}), all tagged \uE027 ${c.tags}, nobody the same character ${c.chars}`); }
    C.ok(r.seven.R === 5 && r.seven.B === 5 && r.seven.people === 7 && r.seven.bots === 3 && Math.abs(r.seven.hR - r.seven.hB) <= 1, `fill: five more joining didn't make way (bots out): ${JSON.stringify(r.seven)}`);
    C.ok(r.three.R === 5 && r.three.B === 5 && r.three.people === 3 && r.three.bots === 7 && Math.abs(r.three.hR - r.three.hB) <= 1, `fill: four leaving didn't bring bots back with the teams even: ${JSON.stringify(r.three)}`);
    C.ok(r.leftOut && r.two2.R === 5 && r.two2.B === 5 && r.two2.bots === 8, `fill: someone leaving mid-round: ${JSON.stringify({ out: r.leftOut, next: r.two2 })}`);
    C.ok(r[11].puppets === r[11].bots, `fill: the bots aren't all drawn: ${JSON.stringify(r[11])}`);
    C.ok(!p.errors.length, 'fill: page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
    console.log(`  fill: ${[1, 2, 5, 11].map(n => `${n}: ${r[n].R}v${r[n].B} (${r[n].bots} bots)`).join(', ')}; join ${r.seven.bots} bots, leave ${r.three.bots}`);
  } catch (e) { C.ok(false, `fill: ${e.message.slice(0, 300)}`); }
  await p.context().close();
}

// ------------------------------------------------------------------ the guns, one by one (a phone held upright)
async function guns(b, C) {
  const p = await soloGame(b, { place: 'garden' });
  try {
    // (the map's own pick-ups out of it, as in solo(): stood on a health kit, the 10 a hit took was eaten straight back
    // and "a hit the host was told about" read 0, one game in twenty)
    const nd = await everybodyDrawn(p); C.ok(!nd, `guns: ${nd} bots never drawn`);
    await ev(p, () => { const s = T.s(); s.closePicker(); s.botsFrozen = true; s.H.ends = s.clock; T.step(0.3); s.noCheck = true; for (const q of s.pk) { q.on = false; q.back = 0; } });
    for (const g of GUN_IDS) {
      const r = await ev(p, (g) => { const s = T.s(), G = s.curG.call({ my: { gun: g } }), out = { g };
        s.mine().alive = true; s.mine().hp = 100; if (s.phase === 'live') s.H.ends = s.clock + 100; s.loadGun(g); s.my.drawEnd = 0; const e = T.target(6); if (!e) return { g, err: 'no bot' };
        // aimed (zoomed in, tighter), then fired at the bot
        const fov0 = RS.player.camera.fov, hip = s.spreadNow(); s.toggleAds(true); T.step(0.45); out.ads = +s.my.adsK.toFixed(2); out.zoom = +(RS.player.camera.fov / fov0).toFixed(2); out.tighter = s.spreadNow() < hip;
        const h = s.headOf(e.id, new RS.THREE.Vector3()); T.aim(h.x, h.y - 0.5, h.z);
        { const r = s.aimRay(), tr = r && s.trace(r.origin, r.direction, 60, G); out.pre = tr ? (tr.hit ? (tr.hit.mate ? 'mate' : tr.hit.id === e.id ? 'target' : 'other:' + tr.hit.id) : tr.glass && tr.glass.size ? 'glass' : 'nothing/wall') : 'noray'; out.dist = +Math.hypot(h.x - RS.player.head.x, h.z - RS.player.head.z).toFixed(1); }
        const mag0 = s.my.mag, hp0 = e.hp; if (G.spin || G.flame) { s.my.firing = true; s.fire(); T.step(0.6); s.my.firing = false; } else { s.my.nextShot = 0; s.fire(); out.magNow = s.my.mag; T.step(G.proj ? 1.2 : 0.45); }
        out.fired = mag0 - (out.magNow ?? s.my.mag); out.hit = hp0 - e.hp; out.marks = s.markM.count; s.toggleAds(false); T.step(0.3);
        // reloaded (its own way)
        s.my.mag = G.mag > 1 ? 1 : 0; s.my.cyc = null; s.doReload(); out.rlType = s.my.rl && s.my.rl.k; out.len = +s.my.reloadLen.toFixed(2);
        if (G.rtype === 'shell') { T.step(0.35 + G.reload * 0.8); out.shell1 = s.my.mag; T.step(G.reload); out.shell2 = s.my.mag; if (G.mag === 1) { out.shell1 = 2; out.shell2 = 3; } }
        else { T.step(s.my.reloadLen * 0.48); const P = s.vGun && s.vGun.userData.parts; out.magOut = !!P && !!P.mag && (!P.mag.visible || P.mag.position.length() > 0.05 || P.mag.position.distanceTo(P.mag.userData.rest || new RS.THREE.Vector3()) > 0.05); }
        T.step(s.my.reloadLen + 0.2); out.full = s.my.mag === G.mag; out.reserve = s.my.reserve;
        // swapped with the other slot and back
        if (G.slot === 'P') { s.swapGun(); T.step(0.1); out.swap1 = s.my.gun; s.swapGun(); T.step(1); out.swap2 = s.my.gun; } else { out.swap1 = 'sidearm'; out.swap2 = g; }
        // the bot carrying this gun goes down: it's left on the floor; I take it (my own one of that slot left in its place)
        if (g !== 'ketchup') { s.F.get(e.id).alive = true; s.bots.get(e.id).alive = true; e.hp = 100; const L = s.load(e.id); L[G.slot] = g; if (G.slot === 'S') L.P = null; const mine = G.slot === 'P' ? (g === 'cheese' ? 'beans' : 'cheese') : (g === 'mustard' ? 'ketchup' : 'mustard'); s.load(s.me)[G.slot] = mine; s.loadGun(mine);
          for (const d of [...s.H.drops.keys()]) { s.H.drops.delete(d); s.send('sdDrop', { d, on: 0 }); }      // (none left from the guns before: a bot put on the same spot dropped theirs there too)
          const n0 = s.drops.size; s.hostKill(e.id, s.me, false); out.dropped = [...s.drops.values()].some(d => d.g === g) && s.drops.size > n0; const D = [...s.drops.values()].reverse().find(d => d.g === g);
          if (s.bomb.st === 'carried' && s.bomb.id === s.me) s.bomb = { st: 'none', id: null };      // (carrying the bomb, standing on a site, the button's PLANT: who carries it is random)
          if (D) { T.stand(D.x, D.z); T.step(0.2); const w = s.actWhat(); out.offer = w && w.k; T.press('#sd-ui .act'); T.step(0.3); out.took = s.my.slots[G.slot] && s.my.slots[G.slot].g; out.gunIn = s.my.gun; out.left = [...s.drops.values()].some(d => d.g === mine); }
          s.F.get(e.id).alive = true; s.bots.get(e.id).alive = true; e.hp = 100; }
        return out; }, g);
      const G = r.g;
      C.ok(!r.err, `guns ${G}: ${r.err}`);
      C.ok(r.ads === 1 && r.zoom < 1 && r.tighter, `guns ${G}: aiming didn't zoom in and tighten it: ${JSON.stringify(r)}`);
      C.ok(r.fired >= 1 && r.hit > 0, `guns ${G}: firing at a bot 6m away didn't use a round and hit it: ${JSON.stringify(r)}`);
      C.ok(r.full && (r.rlType === 'shell' ? r.shell2 === r.shell1 + 1 && r.shell1 >= 2 : r.magOut), `guns ${G}: the reload (${r.rlType}) didn't fill it up its own way: ${JSON.stringify(r)}`);
      C.ok(r.swap1 !== G && r.swap2 === G, `guns ${G}: swapping to the sidearm and back: ${JSON.stringify(r)}`);
      if (G !== 'ketchup') C.ok(r.dropped && r.offer === 'grab' && r.took === G && r.gunIn === G && (r.left || G === 'mustard'), `guns ${G}: dropped when the bot went down and picked up (mine left in its place): ${JSON.stringify(r)}`);
      if (process.env.VERBOSE) console.log('   ', JSON.stringify(r));
    }
    // fire modes (the MONSTER: auto, burst of three, semi), recoil kicking and coming back, the sniper's bolt, the inspect
    const fm = await ev(p, () => { const s = T.s(), P = RS.player, out = {}; s.loadGun('monstor'); s.my.drawEnd = 0; out.modes = [s.fireMode()];
      s.cycleMode(); out.modes.push(s.fireMode()); s.my.mag = 30; s.my.nextShot = 0; s.fire(); T.step(0.5); out.burst = 30 - s.my.mag;
      s.cycleMode(); out.modes.push(s.fireMode()); s.my.mag = 30; s.my.firing = true; s.fire(); T.step(0.6); s.my.firing = false; out.semi = 30 - s.my.mag;
      s.cycleMode(); out.modes.push(s.fireMode()); s.my.mag = 30; const p0 = P.flatPitch; s.my.firing = true; s.fire(); T.step(0.7); s.my.firing = false; out.auto = 30 - s.my.mag; out.kick = +(P.flatPitch - p0).toFixed(3); out.cases = s.cases.length; T.step(1.5); out.back = +(P.flatPitch - p0).toFixed(3);
      s.loadGun('sausage'); s.my.drawEnd = 0; s.my.nextShot = 0; s.fire(); const m1 = s.my.mag; T.step(0.3); out.cyc = !!s.my.cyc; const act = s.vGun.userData.parts.act; out.bolt = +act.rotation.z.toFixed(2); s.my.nextShot = 0; s.fire(); out.noShot = s.my.mag === m1; T.step(1.2); out.cycDone = !s.my.cyc;
      s.loadGun('monstor'); s.my.drawEnd = 0; T.step(0.1); const ry0 = s.vGun.rotation.y; s.inspect(); T.step(1.2); out.inspect = +(s.vGun.rotation.y - ry0).toFixed(2);
      return out; });
    C.ok(fm.modes.join() === 'auto,burst,semi,auto' && fm.burst === 3 && fm.semi === 1 && fm.auto >= 5, `guns: fire modes (auto, burst of 3, semi): ${JSON.stringify(fm)}`);
    C.ok(fm.kick > 0.03 && fm.back < fm.kick * 0.4, `guns: recoil didn't kick the aim up and bring it mostly back: ${JSON.stringify(fm)}`);
    C.ok(fm.cyc && fm.bolt > 0.3 && fm.noShot && fm.cycDone, `guns: the sniper's bolt between shots: ${JSON.stringify(fm)}`);
    C.ok(Math.abs(fm.inspect) > 0.3, `guns: T (inspect) didn't turn the gun to look at: ${JSON.stringify(fm)}`);
    C.ok(fm.cases >= 3, `guns: no empties out of the gun: ${JSON.stringify(fm)}`);
    // the effects by each gun's fx (js/weapons/guns.js): a crossbow fires with no muzzle flash (yours or the world's), a
    // rocket's backblast comes out of the back of the tube (not in your own view), the empties by calibre (a rifle's longer than a pistol's), and
    // an empty that's come to rest lies on its side on the floor (they stood on end or leant, half into the floor)
    const fx = await ev(p, () => { const s = T.s(), Th = RS.THREE, out = {}, lit = () => s.flPool.filter(m => m.visible), off = () => { for (const m of s.flPool) m.visible = false; };
      const shot = (id) => { s.loadGun(id); s.my.drawEnd = 0; s.my.mag = 5; s.my.nextShot = 0; s.fire(); }, noProj = () => { for (const q of s.projs || []) if (q.m.parent) q.m.parent.remove(q.m); s.projs = []; };
      off(); shot('xbow'); out.bow = lit().length; T.step(1 / 30); out.bowFp = !!(s.vm && s.vm.userData.flash && s.vm.userData.flash.visible); noProj();
      const G = (id) => s.curG.call({ my: { gun: id } }), at = new Th.Vector3(0, 1.5, 0), dn = new Th.Vector3(0, 0, -1);      // (someone else's RPG; your own: no backblast in your face)
      off(); s.flash(at, G('rpg'), dn); const L = lit(); out.rpg = L.length; if (L.length >= 2) out.back = +L[0].position.distanceTo(L[1].position).toFixed(2); off(); s.flash(at, G('rpg'), dn, true); out.rpgMine = lit().length; off();
      s.cases.length = 0; shot('ketchup'); shot('monstor'); out.cal = s.cases.map(c => c.cs && c.cs[1]);
      T.step(2.5); const z = new Th.Vector3(); out.still = s.cases.filter(c => c.bounced >= 3).map(c => [+Math.abs(z.set(0, 0, 1).applyEuler(c.r).y).toFixed(2), +((c.p.y - s.floor(c.p.x, c.p.z)) / 0.006 / (c.cs ? c.cs[0] : c.s)).toFixed(2)]);
      s.loadGun('monstor'); return out; });
    C.ok(fx.bow === 0 && !fx.bowFp && fx.rpg >= 2 && fx.rpgMine === 1 && Math.abs(fx.back - 1.23) < 0.05, `guns: the flashes by each gun's fx (none for the crossbow; the RPG's backblast just behind the tube, 1.23 m back from its muzzle): ${JSON.stringify(fx)}`);
    C.ok(fx.cal.length === 2 && fx.cal[0] < 1 && fx.cal[1] > 2 && fx.still.length >= 1 && fx.still.every(([y, h]) => y < 0.05 && Math.abs(h - 1) < 0.1), `guns: the empties by calibre, lying on the floor once still: ${JSON.stringify(fx)}`);
    // what the launchers and the crossbow fire is the gun's own round (js/weapons/guns.js round: the rocket, the 40 mm
    // grenade, the bolt; they flew as a white tube, an olive ball and a yellow stick), in the guns' material, nose first
    // along its path; a bolt that misses sticks where it lands, nose in
    const rd = await ev(p, async () => { const s = T.s(), Th = RS.THREE, A = await import('./js/weapons/asset.js'), M = await import('./js/weapons/mat.js'), out = {};
      const noProj = () => { for (const q of s.projs || []) if (q.m.parent) q.m.parent.remove(q.m); s.projs = []; };
      for (const id of ['rpg', 'scotch', 'xbow']) { noProj(); s.loadGun(id); s.my.drawEnd = 0; s.my.mag = 3; s.my.nextShot = 0; s.fire(); s.projTick(1 / 240); const pr = (s.projs || [])[0];
        if (!pr) { out[id] = 'none'; continue; } const nose = new Th.Vector3(0, 0, -1).applyQuaternion(pr.m.quaternion);
        out[id] = { own: pr.m.geometry === A.wpnRound(id), mat: pr.m.material === M.wpnMaterial(), along: +nose.dot(pr.v.clone().normalize()).toFixed(2) }; }
      const pr = (s.projs || [])[0]; if (pr) { const at = pr.p.clone(), v = pr.v.clone().normalize(); s.projHit(pr, at, new Th.Vector3(0, 1, 0), null); const st = s.stuck[s.stuck.length - 1];      // (the bolt lands where it is now)
        out.stuck = { own: st.m.geometry === A.wpnRound('xbow'), along: +new Th.Vector3(0, 0, -1).applyQuaternion(st.m.quaternion).dot(v).toFixed(2), deep: +st.m.position.clone().sub(at).dot(v).toFixed(3) }; }
      noProj(); s.loadGun('monstor'); return out; });
    C.ok(['rpg', 'scotch', 'xbow'].every(id => rd[id].own && rd[id].mat && rd[id].along > 0.99) && rd.stuck && rd.stuck.own && rd.stuck.along > 0.99 && Math.abs(rd.stuck.deep - 0.05) < 0.002,
      `guns: the launchers and the crossbow fire their own rounds, nose first (a bolt that sticks: 5 cm in): ${JSON.stringify(rd)}`);
    // tracers, holes and smoke (js/sndfx.js; the real guns, the food guns keep their splats): a lit streak (added on, not
    // painted over) flying from the muzzle, the sniper's leaving a vapour trail; a shot into a wall leaves a bullet hole
    // and a puff of dust, not a splat; one stopped just under a raised floor goes on the floor (it was hidden under the
    // garden's deck); smoke out of a shotgun's muzzle, none from a crossbow; all of it gone 2 s later
    const te = await ev(p, async () => { const s = T.s(), Th = RS.THREE, K = await import('./js/sndkit.js'), out = {}, G = (id) => s.curG.call({ my: { gun: id } });
      const a = new Th.Vector3(0, 1.5, 0), b = new Th.Vector3(0, 1.5, -30), wall = new Th.Vector3(0.5, 1.2, -3), n = new Th.Vector3(0, 0, 1), dir = new Th.Vector3(0, 0, -1), vis = () => s.trailPool.filter(m => m.visible).length;
      for (const m of s.trailPool) m.visible = false; s.trs.length = 0; s.tracer(a, b, G('monstor'), false); T.step(1 / 30); out.tr = [s.trM.count, s.trM.material.blending === Th.AdditiveBlending, vis()];
      s.tracer(a, b, G('sausage'), false); out.trail = vis();
      s.clearMarks(); s.puffs.length = 0; s.impact(wall, n, G('monstor')); out.hit = [s.holeM.count, s.markM.count, s.puffs.length];
      s.floor = () => 0.3; s.impact(new Th.Vector3(2, 0.15, 2), new Th.Vector3(0, 1, 0), G('monstor')); delete s.floor; const mm = new Th.Matrix4(); s.holeM.getMatrixAt(s.holeM.count - 1, mm); out.deck = +(new Th.Vector3().setFromMatrixPosition(mm).y - 0.3).toFixed(3);
      s.puffs.length = 0; s.flash(a, G('beans'), dir); out.smoke = s.puffs.length; s.puffs.length = 0; s.flash(a, G('xbow'), dir); out.bowSmoke = s.puffs.length;
      T.step(2); out.after = [s.trM.count, vis(), s.puffM.count]; return out; });
    C.ok(te.tr[0] === 1 && te.tr[1] && te.tr[2] === 0 && te.trail === 1 && te.hit[0] === 1 && te.hit[1] === 0 && te.hit[2] >= 1 && Math.abs(te.deck - 0.008) < 0.002 && te.smoke >= 1 && te.bowSmoke === 0
      && te.after.every(v => v === 0), `guns: tracers, bullet holes, dust and smoke (gone after): ${JSON.stringify(te)}`);
    // THE VINDALOO (js/weapons/items.js): the bomb on the floor and in your hands is the remodelled one, in the weapon
    // material; planting it, its screen and keypad face you (it was turned away) and the screen counts your typing (it
    // only changed when it was on the floor); its blinking lights sit on its two lights and the fuse's end
    const bm = await ev(p, async () => { const s = T.s(), Th = RS.THREE, I = await import('./js/weapons/items.js'), M = await import('./js/weapons/mat.js'), out = {};
      const w = s.bombMesh.children.find(o => o.name === 'item bomb'); out.world = !!w && w.material === M.wpnMaterial();
      const lb = new Th.Box3().setFromBufferAttribute(s.bombLight.geometry.attributes.position); out.lights = [...I.BOMB_PTS.leds, I.BOMB_PTS.spark].every(q => lb.containsPoint(new Th.Vector3(...q)));
      const b0 = { ...s.bomb }, endAct = s.endAct; s.endAct = () => {}; s.bomb.st = 'carried'; s.bomb.id = s.me; s.my.act = { k: 'plant', s: 'A', t0: s.clock, T: 3, x: RS.player.head.x, z: RS.player.head.z }; T.step(0.8);
      const fb = s.vm.userData.bomb, cam = RS.player.camera; out.fp = fb.name === 'item bomb' && fb.visible && fb.children.some(o => o.isMesh && o.material.map === s.face.tex);
      fb.updateMatrixWorld(true); cam.updateMatrixWorld(true); const n = new Th.Vector3(0, 0, 1).transformDirection(fb.matrixWorld), to = cam.getWorldPosition(new Th.Vector3()).sub(fb.getWorldPosition(new Th.Vector3())).normalize();
      out.facing = +n.dot(to).toFixed(2); out.face = s.faceWas; s.my.act = null; s.endAct = endAct; Object.assign(s.bomb, b0); T.step(0.3); return out; });
    C.ok(bm.world && bm.lights && bm.fp && bm.facing > 0.5 && /^\*+$/.test(bm.face || ''), `guns: THE VINDALOO (the new model on the floor and in your hands, its screen to you counting your typing, its lights on it): ${JSON.stringify(bm)}`);
    // damage: tails off with range, heads more, legs less; walls only the right guns get through
    const dm = await ev(p, () => { const s = T.s(), Th = RS.THREE, out = {}, G = (id) => ({ ...s.curG.call({ my: { gun: id } }) });
      const fo = (id, d) => +s.dmgAt(id, d).toFixed(2); out.fall = [fo('monstor', 5), fo('monstor', 40), fo('monstor', 90), fo('beans', 3), fo('beans', 20)];
      s.loadGun('monstor'); const e = T.target(5), h = s.headOf(e.id, new Th.Vector3()), o = RS.player.head.clone();
      const zone = (dy) => { const d = new Th.Vector3(h.x, h.y - dy, h.z).sub(o).normalize(); const t = s.trace(o, d, 60, G('monstor')); return t.hit ? t.hit.z : -1; }; out.zones = [zone(0.05), zone(0.6), zone(1.3)];
      // a thin wall (a board) and a thick one between me and the bot
      const mid = o.clone().lerp(new Th.Vector3(h.x, o.y, h.z), 0.5), dir = new Th.Vector3(h.x, h.y - 0.5, h.z).sub(o).normalize(), thin = new Th.Box3().setFromCenterAndSize(mid, new Th.Vector3(0.2, 3, 0.2)), thick = new Th.Box3().setFromCenterAndSize(mid, new Th.Vector3(1.2, 3, 1.2));
      const thru = (box, id) => { s.extraWalls = [box]; s.grid = null; const t = s.trace(o, dir, 60, G(id)); return t.hit ? 'clear' : 'blocked'; };
      out.thin = ['cheese', 'ketchup', 'sausage'].map(id => thru(thin, id)); out.thick = ['ketchup', 'sausage'].map(id => thru(thick, id));
      s.extraWalls = [thin]; s.grid = null; out.holes = s.trace(o, dir, 60, G('sausage')).holes.length; s.extraWalls = []; s.grid = null; out.clear = !!s.trace(o, dir, 60, G('sausage')).hit;
      // the host's damage from a wallbang hit, and a leg hit
      const hp0 = e.hp; s.hostHit(s.me, { v: e.id, d: 20, z: 2, wb: 1, g: 'monstor' }); out.legHit = hp0 - e.hp; return out; });
    C.ok(dm.fall[0] === 1 && dm.fall[1] < 1 && dm.fall[2] <= dm.fall[1] && dm.fall[3] === 1 && dm.fall[4] < 0.5, `guns: damage falloff: ${JSON.stringify(dm.fall)}`);
    C.ok(dm.zones.join() === '1,0,2', `guns: head, body, legs (aiming at each): ${JSON.stringify(dm.zones)}`);
    C.ok(dm.thin.join() === 'blocked,blocked,blocked' && dm.thick.join() === 'blocked,blocked' && dm.holes === 1 && dm.clear, `guns: walls (nothing goes through a board or a wall, one mark on it; with it gone the shot gets there): ${JSON.stringify(dm)}`);
    C.ok(dm.legHit === 20, `guns: the host didn't take a leg hit: ${JSON.stringify(dm)}`);
    // a window: the first shot breaks it (and is stopped), then shots go through the gap
    // every gun's own reload and empty click
    const snd = await ev(p, (ids) => { const s = T.s(), bad = []; s.mine().alive = true;
      for (const g of ids) { s.loadGun(g); s.my.drawEnd = 0; s.my.spin = 99; s.my.mag = 0; s.my.reserve = 50; s.my.reloadEnd = 0; s.my.rl = null; window.__sfxLog = []; s.doReload(); const rl = window.__sfxLog.filter(n => /^sd_rl_/.test(n));
        s.cancelReload(); s.my.mag = 0; s.my.reserve = 0; s.clickT = 0; s.my.nextShot = 0; s.my.spin = 99; window.__sfxLog = []; s.shootOnce(); const dry = window.__sfxLog.filter(n => /^sd_dry_/.test(n));
        if (rl[0] !== 'sd_rl_' + g || dry[0] !== 'sd_dry_' + g) bad.push([g, rl[0], dry[0]]); }
      window.__sfxLog = null; return bad; }, GUN_IDS);
    C.ok(!snd.length, `guns: a gun's reload / empty click isn't its own: ${JSON.stringify(snd)}`);
    // hit reactions: a bot flinches when hit, falls the way the shot went when it's down, even running at me (it kept its
    // run and fell on whoever shot it, and so did one still catching up with where it had been put); you hear it muffled near death
    const hr = await ev(p, () => { const s = T.s(); s.mine().alive = true; s.mine().hp = 150; s.loadGun('monstor'); const e = T.target(8, 0.5, 1.5); if (!e) return { err: 'no bot' }; const av = s.avatar(e.id); if (!av || !av.c) return { err: 'no puppet' };
      T.step(0.6); const b = s.bots.get(e.id), P = RS.player.head, L0 = Math.hypot(P.x - b.x, P.z - b.z), ux = (P.x - b.x) / L0, uz = (P.z - b.z) / L0;
      const run = (n) => { for (let i = 0; i < n; i++) { b.x += ux * 0.15; b.z += uz * 0.15; T.step(1 / 30); } };      // (at a sprint, straight at me)
      run(12); let fl = null; const of = av.c.flinch; av.c.flinch = function (d, a) { fl = a; return of.call(this, d, a); }; s.hostDamage(e.id, 'me', 20, false); run(2); av.c.flinch = of;
      const ch = () => { const r = av.c.rag && av.c.rag.parts && av.c.rag.parts.chest; return r ? Math.hypot(r.body.position.x - P.x, r.body.position.z - P.z) : -1; }, d0 = ch(); s.hostKill(e.id, 'me', false); T.step(0.8); const d1 = ch();
      const me = s.mine(); me.hp = 10; T.step(0.1); const mk = s.muffK; me.hp = 150; T.step(0.1); const mk2 = s.muffK;
      // (and again, coming down as it's shot (a stride's way down, or a flinch's dip: a body coming down at 2m/s and more
      // folded onto its knees and tipped over onto whoever shot it, one time in six or so). As it goes limp, every part's
      // knocked back a step, the higher the harder (the top goes first, over from the feet), and nothing keeps coming down
      // faster than a stumble: read straight after the shot, before the physics has a say)
      const down = av.down > 1e5; s.F.get(e.id).alive = true; s.bots.get(e.id).alive = true; e.hp = 100; av.down = 0.001; T.step(1.5);
      let drop = null; { const e2 = T.target(8, 0.5, 1.5), av2 = e2 && s.avatar(e2.id), R2 = av2 && av2.c && av2.c.rag;
        if (R2 && R2.parts) { T.step(0.6); const b2 = s.bots.get(e2.id), L2 = Math.hypot(P.x - b2.x, P.z - b2.z), vx = (P.x - b2.x) / L2, vz = (P.z - b2.z) / L2; for (let i = 0; i < 12; i++) { b2.x += vx * 0.15; b2.z += vz * 0.15; T.step(1 / 30); }
          const c2 = R2.parts.chest.body.position, Lc = Math.hypot(c2.x - P.x, c2.z - P.z), ox = (c2.x - P.x) / Lc, oz = (c2.z - P.z) / Lc;      // (the shot's way: from me to its chest)
          for (const q of R2.list) q.body.velocity.y = -2.5; s.hostKill(e2.id, 'me', false);
          const back = (q) => q.body.velocity.x * ox + q.body.velocity.z * oz, legs = ['lLegL', 'lLegR'].map(n => R2.parts[n]).filter(Boolean);
          drop = { least: +Math.min(...R2.list.map(back)).toFixed(2), top: +(back(R2.parts.head) - Math.max(...legs.map(back))).toFixed(2), down: +Math.min(...R2.list.map(q => q.body.velocity.y)).toFixed(2) };
          s.F.get(e2.id).alive = true; s.bots.get(e2.id).alive = true; e2.hp = 100; T.step(0.8); av2.down = 0.001; T.step(1.5); } }
      if (s.phase === 'live') s.H.ends = s.clock + 100;      // (the round's clock put back: what's after has the time it had)
      return { fl, down, d0: +d0.toFixed(2), d1: +d1.toFixed(2), mk, mk2, drop }; });
    C.ok(hr.fl > 0 && hr.down && hr.d1 > hr.d0 + 0.2 && hr.mk > 0.5 && !hr.mk2, `guns: hit reactions (a flinch, a fall away from the shot, muffled near death and back): ${JSON.stringify(hr)}`);
    C.ok(hr.drop && hr.drop.least >= 1.19 && hr.drop.top > 0.4 && hr.drop.down >= -0.31, `guns: shot dead coming down mid-stride (every part knocked back, the head more than the feet, none still coming down fast): ${JSON.stringify(hr.drop)}`);
    // crouched (a bot planting): lower, knees bent; sprinting (a bot running, not shooting): its gun down
    const cs = await ev(p, () => { const s = T.s(); s.botsFrozen = true; const e = T.target(6); if (!e) return { err: 'no bot' }; const f = s.F.get(e.id), av = s.avatar(e.id), b = s.bots.get(e.id), hy = () => av.headPos ? av.headPos().y : -1;
      f.shotT = -99; T.step(0.5); const y0 = hy(); f.acting = 'plant'; T.step(0.8); const out = { ck: +(av.c.crouchK || 0).toFixed(2), drop: +(y0 - hy()).toFixed(2) }; f.acting = null; T.step(0.8);
      const gm = s.rGuns.get(e.id), pitch = () => { const v = new RS.THREE.Vector3(0, 0, -1).applyQuaternion(gm.quaternion); return +v.y.toFixed(2); }; out.aim = pitch();
      for (let i = 0; i < 20; i++) { b.x += 0.15; T.step(1 / 30); } out.run = pitch(); return out; });
    C.ok(cs.ck > 0.8 && cs.drop > 0.15 && cs.run < cs.aim - 0.4, `guns: other players' crouch (lower) and sprint (gun down) poses: ${JSON.stringify(cs)}`);
    // aimed down the sights, every gun: its own sight's on your eye line and you can see past it. Nothing of the gun (or
    // the hands) over what you're aiming at or anywhere above it but the sight's own housing; a red dot or a prism sight
    // is looked through (nothing drawn inside its tube: fparms.js fpHole, which these rays don't know about: left out here)
    // (your own arms' holds worked out first: off the page a bit at a time, which a busy machine takes its time over)
    const armed = await ev(p, async (ids) => { const s = T.s(), left = new Set(ids); window.__white = 0; for (let i = 0; i < 300 && left.size; i++) { for (const g of left) { s.loadGun(g); s.my.drawEnd = 0; T.step(0.1); const U = s.vm && s.vm.userData; if (U && s.vm.visible && (U.rH.visible || U.lH.visible)) window.__white++; if (U && U.fpOn) left.delete(g); } await new Promise(r => setTimeout(r, 60)); } return [...left]; }, GUN_IDS);
    C.ok(!armed.length, `guns: your own arms never came up holding: ${armed.join(', ')}`);
    { const n = await ev(p, () => window.__white); C.ok(n === 0, `guns: the plain stand-in hands showed ${n} times as a gun came up (it waits under the screen for your own: sndguns.js poseVM)`); }
    const sights = await ev(p, (ids) => { const s = T.s(), Th = RS.THREE, cam = RS.player.camera, rc = new Th.Raycaster(), bad = []; s.mine().alive = true;
      for (const g of ids) { s.loadGun(g); s.my.drawEnd = 0; s.my.ads = true; T.step(0.7); if (!s.vm) { bad.push([g, 'no view model']); continue; } s.vm.updateMatrixWorld(true); cam.updateMatrixWorld(true);
        const H = s.holePx, tube = ['monstor', 'gravy', 'scotch', 'cheese', 'baguette', 'rpg', 'xbow'].includes(g), asp = cam.aspect; if (tube !== !!H || (H && !(H[2] > 0.03 && Math.hypot(H[0], H[1]) < H[2] * 0.5))) bad.push([g, 'looked through', H]);
        if (H) { const A = document.querySelector('#sd-adot'), q = A.getBoundingClientRect(); if (!A.classList.contains('on') || Math.hypot(q.left + q.width / 2 - innerWidth / 2, q.top + q.height / 2 - innerHeight / 2) > q.width / 4) bad.push([g, 'the glass', q.left, q.top, q.width]); }
        let hits = 0, first = ''; for (const x of [-0.3, -0.15, 0, 0.15, 0.3]) for (const y of [0.02, 0.05, 0.1, 0.15, 0.3]) { if (H && Math.hypot(x * asp - H[0], y - H[1]) < H[2] * 3.3) continue;      /* (the tube itself) */ rc.setFromCamera(new Th.Vector2(x, y), cam); const hs = rc.intersectObject(s.vm, true).filter(h => { if (h.distance > 3 || h.distance < cam.near || (h.object.material && h.object.material.transparent && h.object.material.opacity < 0.9)) return false; for (let o = h.object; o; o = o.parent) { if (!o.visible) return false; if (o === s.vm) return true; } return true; }); if (hs.length) { hits++; first = first || [x, y] + ' ' + hs[0].object.name + '@' + hs[0].distance.toFixed(3); } }
        if (hits) bad.push([g, hits, +(s.my.adsK || 0).toFixed(2), first]); s.my.ads = false; T.step(0.4); }
      return bad; }, GUN_IDS);
    C.ok(!sights.length, `guns: aimed in, the gun's own sights aren't what you aim with, or it's in the way: ${JSON.stringify(sights)}`);
    // the guns are the real-looking ones, whatever was picked before (the food guns and their switch are out: 2.31.476)
    const fw = await ev(p, async () => { const K = await import('./js/sndkit.js'), s = T.s(), ph = s.phase; s.closePicker(); s.phase = 'buy'; s.openPicker(); const n = document.querySelector('#sd-pick .card[data-g="ketchup"] .nm').textContent; s.closePicker(); s.phase = ph;
      return { shop: n, own: K.GUNS.every(G => K.gunModel(G.id).pbr), names: K.GUNS.map(G => G.name).join(), kept: localStorage.getItem('rs_foodguns') }; });
    C.ok(/9MM PISTOL/.test(fw.shop) && fw.own && !/KETCHUP|SCOTCH|BEAN|CHEESE|GRAVY|SAUSAGE|BAGUETTE/i.test(fw.names) && fw.kept === null, `guns: every gun is the real-looking one, with its own model and name: ${JSON.stringify(fw)}`);
    // range: past its type's reach a gun does next to nothing (a sniper doesn't drop off); two of each type, all free; the bots' levels
    const rg = await ev(p, async () => { const K = await import('./js/sndkit.js'), s = T.s(), types = {}; for (const G of K.GUNS) types[G.type] = (types[G.type] || 0) + 1;
      const lv = ['easy', 'normal', 'hard'].map(k => { history.replaceState(null, '', location.pathname + location.search.replace(/&?bots=\w+/, '') + '&bots=' + k); s.lvlT = null; return s.botLvl().aim; });
      return { pistol40: +K.falloff(K.GUN.ketchup, 40).toFixed(2), smg50: +K.falloff(K.GUN.cheese, 50).toFixed(2), shot20: +K.falloff(K.GUN.beans, 20).toFixed(2), sniper80: +K.falloff(K.GUN.sausage, 80).toFixed(2), rifle20: +K.falloff(K.GUN.monstor, 20).toFixed(2), types, free: K.GUNS.every(G => !G.cost), lv }; });
    C.ok(rg.pistol40 < 0.15 && rg.smg50 < 0.15 && rg.shot20 < 0.15 && rg.sniper80 >= 0.5 && rg.rifle20 > 0.6 && Object.entries(rg.types).every(([t, n]) => n === (t === 'HEAVY' ? 3 : 2)) && Object.keys(rg.types).length === 6 && rg.free && rg.lv[0] < rg.lv[1] && rg.lv[1] < rg.lv[2],
      `guns: range per type, two guns a type, all free, EASY < NORMAL < HARD bots: ${JSON.stringify(rg)}`);
    // nobody shoots through a wall: a bot's shots at me, and a hit someone claims (the host's check)
    const wb = await ev(p, () => { const s = T.s(), Th = RS.THREE, me = s.mine(); me.alive = true; s.botsFrozen = true; const e = T.target(6); if (!e) return { err: 'no bot' }; const b = s.bots.get(e.id), f = s.F.get(e.id);
      const BG = s.curG(); const P = RS.player.head, q = new Th.Vector3(P.x, P.y, P.z), dist = Math.hypot(b.x - P.x, b.z - P.z);
      b.yaw = Math.atan2(-(P.x - b.x), -(P.z - b.z)); b.skill = 1; b.target = s.me;
      const shots = () => { me.hp = 150; me.alive = true; for (let i = 0; i < 40; i++) { b.mag = 30; s.botFire(b, f, BG, q.clone(), dist); } T.step(0.1); return 150 - me.hp; };
      const claim = () => { me.hp = 150; me.alive = true; s.H.hits = {}; const L = s.load(e.id); L.P = BG.id; s.hostHit(e.id, { v: s.me, d: 10, g: BG.id, z: 0 }); T.step(0.1); return 150 - me.hp; };
      const open = { bot: shots(), claim: claim() }; const mid = new Th.Vector3((b.x + P.x) / 2, 1, (b.z + P.z) / 2);
      s.extraWalls = [new Th.Box3(new Th.Vector3(mid.x - 0.4, -1, mid.z - 0.4), new Th.Vector3(mid.x + 0.4, 4, mid.z + 0.4))]; s.grid = null;
      const walled = { bot: shots(), claim: claim() }; s.extraWalls = []; s.grid = null; me.hp = 150; return { open, walled }; });
    C.ok(wb.open && wb.open.bot > 0 && wb.open.claim > 0 && wb.walled.bot === 0 && wb.walled.claim === 0, `guns: shots through a wall (a bot's, or a hit the host was told about): ${JSON.stringify(wb)}`);
    // the scotch egg's splash: hurts in the open, not through a wall
    const egg = await ev(p, () => { const s = T.s(), Th = RS.THREE; s.mine().alive = true; s.loadGun('scotch'); const G = s.curG(), e = T.target(6); if (!e) return { err: 'no bot' };
      const h = s.headOf(e.id, new Th.Vector3()), P = RS.player.head, dir = new Th.Vector3(P.x - h.x, 0, P.z - h.z).normalize(), at = new Th.Vector3(h.x + dir.x * 1.8, s.floor(h.x, h.z) + 0.3, h.z + dir.z * 1.8);
      const hit = () => { e.hp = 150; e.alive = true; s.F.get(e.id).alive = true; s.projHit({ G, owner: s.me, kind: 'egg', v: new Th.Vector3() }, at.clone(), new Th.Vector3(0, 1, 0), null); T.step(0.1); return 150 - e.hp; };
      const open = hit(); const mid = at.clone().lerp(new Th.Vector3(h.x, at.y, h.z), 0.5), w = new Th.Box3(new Th.Vector3(mid.x - 0.6, mid.y - 1.5, mid.z - 0.6), new Th.Vector3(mid.x + 0.6, mid.y + 3, mid.z + 0.6));
      s.extraWalls = [w]; s.grid = null; const walled = hit(); s.extraWalls = []; s.grid = null; return { open, walled }; });
    C.ok(egg.open > 20 && egg.walled === 0, `guns: the scotch egg's splash (hurts in the open, not through a wall): ${JSON.stringify(egg)}`);
    // the RPG: bought, one rocket loaded + 2 spare, fired (a rocket flies), and its splash hurts in the open, less far off, not through a wall
    const rpg = await ev(p, () => { const s = T.s(), Th = RS.THREE; s.mine().alive = true; s.loadGun('rpg'); const G = s.curG(), e = T.target(6); if (!e) return { err: 'no bot' };
      const out = { mag: s.my.mag, res: s.my.reserve, type: G.type, cost: G.cost >= 0 }; s.my.drawEnd = 0; s.my.nextShot = 0; s.fire(); out.flew = !!(s.projs && s.projs.some(x => x.kind === 'rocket')); out.magAfter = s.my.mag; for (const x of s.projs || []) s.grp.remove(x.m); s.projs = [];
      const h = s.headOf(e.id, new Th.Vector3()), P = RS.player.head, dir = new Th.Vector3(P.x - h.x, 0, P.z - h.z).normalize(), fl = s.floor(h.x, h.z);
      const hit = (d) => { const at = new Th.Vector3(h.x + dir.x * d, fl + 0.3, h.z + dir.z * d); e.hp = 150; e.alive = true; s.F.get(e.id).alive = true; s.projHit({ G, owner: s.me, kind: 'rocket', v: new Th.Vector3() }, at, new Th.Vector3(0, 1, 0), null); T.step(0.1); return 150 - e.hp; };
      out.near = hit(1.5); out.far = hit(4.5); out.out = hit(8); const at = new Th.Vector3(h.x + dir.x * 1.5, fl + 0.3, h.z + dir.z * 1.5), mid = at.clone().lerp(new Th.Vector3(h.x, at.y, h.z), 0.5);
      // (a pillar between, 60cm square: it was 1.2m, and with the bot off on a slant from me the blast's middle and the
      // bot's head, 75cm either side of it, were both inside it, and a wall round where a line starts doesn't stop it)
      s.extraWalls = [new Th.Box3(new Th.Vector3(mid.x - 0.3, mid.y - 1.5, mid.z - 0.3), new Th.Vector3(mid.x + 0.3, mid.y + 3, mid.z + 0.3))]; s.grid = null; out.walled = hit(1.5); s.extraWalls = []; s.grid = null; return out; });
    C.ok(rpg.mag === 1 && rpg.res === 2 && rpg.type === 'HEAVY' && rpg.flew && rpg.magAfter === 0 && rpg.near > 60 && rpg.near > rpg.far && rpg.far > 0 && rpg.out === 0 && rpg.walled === 0, `guns: the RPG (1+2 rockets, flies, splash falls off with distance, stopped by a wall): ${JSON.stringify(rpg)}`);
    // WHAT GOES OFF (sndblast.js): stood right by a rocket going off you're dead, whatever your health; a wall between, not a
    // scratch; further off, hurt, less the further; past its edge, nothing. THE BOMB's far bigger (and gets everyone). Its
    // look (the fireball, the smoke, the bits, the light) builds no shader
    // (the level's own shaders all built first, as maps() waits (js/shaderwarm.js builds them a few at a time between this
    // test's steps, and starts again each time a body arrives): still at it here, its own batch was counted as the bang's,
    // one run in fifteen, the game's start a little slower)
    await p.waitForFunction(() => window.__shaderWarm, null, { timeout: 240000 }).catch(() => {});
    const bl = await ev(p, async () => { const s = T.s(), Th = RS.THREE, R = RS.renderer, K = await import('./js/sndkit.js'); s.mine().alive = true; s.loadGun('rpg'); const G = s.curG(), e = T.target(6); if (!e) return { err: 'no bot' };
      const h = s.headOf(e.id, new Th.Vector3()), P = RS.player.head, dir = new Th.Vector3(P.x - h.x, 0, P.z - h.z).normalize(), fl = s.floor(h.x, h.z), at = (d) => new Th.Vector3(h.x + dir.x * d, fl + 0.5, h.z + dir.z * d);
      const wall = (d) => { const a = at(d), m = a.clone().lerp(new Th.Vector3(h.x, a.y, h.z), 0.5); s.extraWalls = [new Th.Box3(new Th.Vector3(m.x - 0.25, fl - 0.5, m.z - 0.25), new Th.Vector3(m.x + 0.25, fl + 4, m.z + 0.25))]; s.grid = null; };
      const go = (d, hp, walled) => { const f = s.F.get(e.id); f.hp = hp; f.alive = true; if (walled) wall(d); s.hostBlastAt(s.me, at(d), G); s.extraWalls = []; s.grid = null; T.step(0.1); return f.alive ? Math.round(f.hp) : 'dead'; };
      const pr0 = R.info.programs.length, out = { next: go(1, 150), tough: go(2.2, 1e6), walled: go(1.2, 150, true), mid: go(4.5, 150), far: go(5.5, 150) };
      const B = K.BLAST; out.edge = [K.blastDmg(B.rocket, B.rocket.r - 0.1), K.blastDmg(B.rocket, B.rocket.r + 0.1), K.blastDmg(B.rocket, B.rocket.kill + 0.01)];
      const bh = (walled) => { if (walled) wall(4); const r = s.blastHits(e.id === s.me ? '' : s.me, at(4), 'bomb').find(x => x.id === e.id); s.extraWalls = []; s.grid = null; return r ? r.dmg : 0; };
      const thru = B.bomb.thru; out.bomb = { at4: bh(false), walled: bh(true), mid: K.blastDmg(B.bomb, 15), out: K.blastDmg(B.bomb, B.bomb.r + 0.5), kill: B.bomb.kill / B.rocket.kill, r: B.bomb.r / B.rocket.r, thru };
      B.bomb.thru = 0; out.bomb.pastThru = bh(true); B.bomb.thru = thru;
      s.blastFx(at(3), 'rocket'); s.blastFx(at(3), 'nade'); T.step(0.15); R.render(RS.scene, RS.player.camera); s.boomFx = 0; s.blastFx(at(3), 'bomb'); T.step(0.15); R.render(RS.scene, RS.player.camera); for (let i = 0; i < 400 && s.blasting(); i++) RS.sim(1 / 30); R.render(RS.scene, RS.player.camera);
      out.newProgs = R.info.programs.length - pr0; out.debris = s.debM ? s.debM.count : -1; out.idle = !s.blasting(); return out; });
    C.ok(bl.next === 'dead' && bl.tough === 'dead' && bl.walled === 150 && typeof bl.mid === 'number' && typeof bl.far === 'number' && bl.mid < 150 && bl.far < 150 && bl.mid < bl.far && bl.edge[0] > 0 && bl.edge[1] === 0 && bl.edge[2] > 100,
      `guns: a rocket going off (stood by it: dead, however tough; a wall: untouched; further off: hurt less; past its edge: nothing): ${JSON.stringify(bl)}`);
    const kill = (x) => x === Infinity || x === null;      // (a kill: Infinity, null once it's been through JSON)
    C.ok(kill(bl.bomb.at4) && kill(bl.bomb.walled) && bl.bomb.thru >= 4 && bl.bomb.pastThru === 0 && bl.bomb.mid > 0 && bl.bomb.out === 0 && bl.bomb.kill >= 3 && bl.bomb.r >= 2.5,
      `guns: THE BOMB (a kill 4m off, a wall or not, as it always was; further off a wall saves you; hurt at 15m, nothing past its edge, far bigger than a rocket): ${JSON.stringify(bl.bomb)}`);
    C.ok(bl.newProgs === 0 && bl.idle, `guns: a rocket, a grenade and THE BOMB going off built ${bl.newProgs} new shader(s) (or never finished: ${bl.idle})`);
    // heavy guns slow you down; everyone else's gun held in their hands (no arm stretched off to it)
    const wt = await ev(p, () => { const s = T.s(), P = RS.player, sp = (g) => { s.loadGun(g); s.my.drawEnd = 0; s.updateSpeed(); return P.speedMul; };
      const out = { pistol: sp('ketchup'), rifle: sp('monstor'), heavy: sp('gravy') }; s.loadGun('ketchup'); s.updateSpeed();
      for (const [id, f] of s.F) if (id !== s.me) { f.alive = true; const b = s.bots.get(id); if (b) b.alive = true; } s.botsFrozen = true; T.step(0.3);
      const holds = []; for (const [id, f] of s.F) { if (id === s.me) continue; const av = s.avatar(id), h = s.headOf(id, new RS.THREE.Vector3()); if (!av || !h || av.down > 0) continue; const gh = av.gunHold; holds.push(gh && gh.R ? +gh.R.distanceTo(h).toFixed(2) : -1); }
      out.holds = holds; return out; });
    C.ok(wt.pistol > wt.rifle && wt.rifle > wt.heavy && wt.heavy < 0.9, `guns: heavier guns aren't slower: ${JSON.stringify(wt)}`);
    C.ok(wt.holds.length >= 3 && wt.holds.every(d => d > 0.1 && d < 0.85), `guns: someone's gun isn't in their hands (no hold, or out of arm's reach of their head): ${JSON.stringify(wt.holds)}`);
    const win = await ev(p, () => { const s = T.s(), Th = RS.THREE, w = s.windows.find(w => { const sz = w.box.getSize(new Th.Vector3()); return sz.y > 0.8 && w.c.y > 0.8 && w.c.y < 2.2; }); if (!w) return { none: s.windows.length };
      const sz = w.box.getSize(new Th.Vector3()), nrm = sz.x < sz.z ? new Th.Vector3(1, 0, 0) : new Th.Vector3(0, 0, 1); let side = null;
      for (const sg of [1, -1]) { const x = w.c.x + nrm.x * sg * 2.5, z = w.c.z + nrm.z * sg * 2.5, nav = RS.room.nav, k = nav.idx(x, z); if (k >= 0 && nav.free[k]) { side = [x, z]; break; } } if (!side) return { noSide: true, n: s.windows.length };
      T.stand(side[0], side[1]); s.loadGun('monstor'); s.my.drawEnd = 0; T.aim(w.c.x, w.c.y, w.c.z); const o = RS.player.head.clone(), d = new Th.Vector3().copy(w.c).sub(o).normalize();
      const t0 = s.trace(o, d, 30, s.curG()); s.my.nextShot = 0; s.fire(); T.step(0.2); const t1 = s.trace(o, d, 30, s.curG());
      const out = { n: s.windows.length, first: t0.glass, broken: w.broken, hidden: !w.mesh.visible, after: t1.glass, bits: s.bits.length };
      s.mendGlass(); out.mended = !w.broken && w.mesh.visible; return out; });
    C.ok(win.n > 0 && win.first >= 0 && win.broken && win.hidden && win.after !== win.first && win.bits > 0 && win.mended, `guns: a window didn't stop the first shot and shatter (then let shots through), or come back next round: ${JSON.stringify(win)}`);
    C.ok(!p.errors.length, 'guns: page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
    console.log(`  guns: modes ${JSON.stringify(fm)}; damage ${JSON.stringify(dm)}`);
  } catch (e) { C.ok(false, `guns: ${e.message.slice(0, 400)}`); }
  await p.context().close();
}

// ------------------------------------------------------------------ FOOD WEAPONS off (the default): no food in the HOW TO PLAY pages
const FOOD_RE = 'burger|kebab|curry|sausage|greasy|salad|monstor|sauce|gravy|beans';
async function helpNoFood(b, C) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true });
  try {
    await p.goto('http://game.local/index.html?go=1&place=pub&mode=snd');
    await p.waitForFunction(() => window.RS && document.getElementById('ui-howto-btn'), null, { timeout: 180000 });
    const txt = await ev(p, () => { const out = []; document.getElementById('ui-howto-btn').click(); for (let i = 0; i < 12; i++) { out.push(document.getElementById('uh-title').textContent + ' ' + document.getElementById('uh-lines').textContent); const n = document.getElementById('uh-next'); if (!n || n.hidden) break; n.click(); } return out; });
    const bad = txt.filter(t => new RegExp(FOOD_RE, 'i').test(t)).map(t => t.slice(0, 90));
    C.ok(txt.length >= 6 && !bad.length, `solo: food on Search & Destroy's HOW TO PLAY pages (${txt.length} pages): ${JSON.stringify(bad)}`);
  } catch (e) { C.ok(false, `solo (help pages): ${e.message.slice(0, 300)}`); }
  await p.context().close();
}

// ------------------------------------------------------------------ solo, on a phone held upright
// ------------------------------------------------------------------ on a phone held upright: PICKING TEAMS, the whole-screen shop, the spectator's orbit, the plain site, THE BANG
async function teamPick(b, C) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }), shot = (n) => process.env.SHOTS ? p.screenshot({ path: `${process.env.SHOTS}/snd2-${n}.png`, timeout: 90000 }).catch(e => console.log('   shot ' + n + ': ' + e.message.slice(0, 80))) : null;
  // every frame from the page's start: is the game showing (no load screen, no PICKING TEAMS), and where am I
  await p.addInitScript(() => { window.__tp = []; const f = () => { try { const s = window.RS && RS.director && RS.director.snd; if (s && RS.player && window.__tp.length < 4000) window.__tp.push({ vis: !document.querySelector('#loadscreen.on:not(.fade)') && !document.querySelector('#sd-teams.on'), x: RS.player.head.x, z: RS.player.head.z, r: s.round }); } catch (e) {} requestAnimationFrame(f); }; requestAnimationFrame(f); });
  try {
    await startGame(p, { place: 'garden', mode: 'snd' }); await ev(p, HELP);
    await p.waitForFunction(() => window.__tp.filter(e => e.r >= 1).length >= 3, null, { timeout: 120000 }).catch(() => {});
    const tp = await ev(p, () => { const s = T.s(), sp = s.roundMsg && s.roundMsg.sp && s.roundMsg.sp[s.me], f = window.__tp, first = f.findIndex(e => e.r >= 1);
      return { sp, n: f.length, hidden0: f.filter(e => e.r === 0).length, shownEarly: f.filter(e => e.r === 0 && e.vis).length, off: sp ? f.slice(first, first + 3).filter(e => e.vis && Math.hypot(e.x - sp[0], e.z - sp[1]) > 0.6).map(e => [e.x, e.z].map(v => +v.toFixed(2))) : null, gone: !document.querySelector('#sd-teams.on') }; });
    C.ok(tp.sp && tp.hidden0 > 0 && tp.shownEarly === 0 && tp.off && !tp.off.length && tp.gone, `phone: a frame of the game showed before the teams were picked, or off my spawn after: ${JSON.stringify(tp)}`);
    await ev(p, () => { RS.renderer.setAnimationLoop(null); const s = T.s(); s.closePicker(); s.covering = true; s.coverTick(false); }); await sleep(300);
    { const t = await textProblems(p, '#sd-teams'); C.ok(!t.length, `phone: PICKING TEAMS' text: ${JSON.stringify(t.slice(0, 3))}`); } await shot('teampick');
    await ev(p, () => T.s().coverOff());
    // ---- the shop: the whole screen, PAUSE over it (on screen, nothing on top of it)
    const fit = async (what) => { await sleep(350); const r = await ev(p, () => { const W = innerWidth, H = innerHeight, q = (c) => document.querySelector('#sd-pick ' + c).getBoundingClientRect(), rb = q('.rb'), dk = q('.dk'), stg = q('.stg'), pb = document.getElementById('menu-btn'), pr = pb.getBoundingClientRect(), u = document.elementFromPoint(pr.left + pr.width / 2, pr.top + pr.height / 2);
      return { big: dk.bottom - rb.top > H * 0.8 && dk.width > W * 0.9 && stg.height > H * 0.3, dk: [dk.left, dk.top, dk.right, dk.bottom].map(Math.round), pause: getComputedStyle(pb).display !== 'none' && pr.width > 10 && pr.left >= 0 && pr.top >= 0 && pr.right <= W && pr.bottom <= H && (u === pb || pb.contains(u)), over: u && (u.id || u.className) }; });
      const bt = await btnProblems(p, '#sd-pick'), t = await textProblems(p, '#sd-pick');
      C.ok(r.big && r.pause, `phone: the shop (${what}) doesn't fill the screen, or PAUSE isn't on top of it: ${JSON.stringify(r)}`); C.ok(!bt.length && !t.length, `phone: the shop (${what}): ${JSON.stringify([...bt, ...t].slice(0, 3))}`); };
    await ev(p, () => { const s = T.s(); if (!s.pickOpen) s.openPicker(); }); await fit('open'); await shot('shop');
    await ev(p, () => document.querySelector('#sd-pick .tab[data-t="SNIPER"]').click()); await fit('a type'); await shot('shop-list');
    await ev(p, () => document.querySelector('#sd-pick .ins').click()); await fit('inspect'); await shot('shop-inspect');
    await ev(p, () => { T.s().closePicker(); });
    // ---- the site: one picture on the floor (a soft red patch with no ring round its edge (the owner's call, 2.31.247), a warning sign, the letter), nothing round it
    const site = await ev(p, () => { const s = T.s(), A = s.sites.A, img = A.decal.material.map.image.getContext('2d'), px = (x, y) => [...img.getImageData(x, y, 1, 1).data];
      const kids = s.grp.children.filter(o => Math.hypot(o.position.x - A.x, o.position.z - A.z) < A.r + 1.5 && /site|beacon/.test(o.name) || /sd site props/.test(o.name)).map(o => o.name);
      return { keys: Object.keys(A).sort().join(','), kids, ring: px(256, 20), sign: px(200, 365), mid: px(256, 112) }; });
    const soft = (c) => c[0] > 180 && c[1] < 80 && c[2] < 80 && c[3] > 20 && c[3] < 120, yel = (c) => c[0] > 200 && c[1] > 170 && c[2] < 80;
    C.ok(site.keys === 'L,decal,r,x,z' && site.kids.length === 1 && soft(site.ring) && yel(site.sign) && site.mid[0] > 200 && site.mid[1] > 200, `the bomb site isn't just a soft red patch (no ring at its edge) with a warning sign and its letter: ${JSON.stringify(site)}`);
    await ev(p, () => { const s = T.s(), A = s.sites.A; s.closePicker(); s.botsFrozen = true; s.H.ends = s.clock; T.step(0.5); T.clearPops(); T.step(0.1); const Th = RS.THREE, y = s.floor(A.x, A.z), cam = window.__shotCam = new Th.PerspectiveCamera(60, innerWidth / innerHeight, 0.05, 200); window.__view = (R, H) => { const c = new Th.Vector3(A.x, y + 0.6, A.z); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, q = new Th.Vector3(A.x + Math.sin(a) * R, y + H, A.z + Math.cos(a) * R); if (s.canSee(q, c) && s.canSee(q, c.clone().add({ x: 0, y: 2, z: 0 }))) { cam.position.copy(q); break; } } cam.lookAt(A.x, y + H * 0.25, A.z); cam.updateMatrixWorld(); }; cam.fov = 80; cam.near = 2.4; cam.position.set(A.x, y + 3.6, A.z + 0.01); cam.lookAt(A.x, y, A.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); RS.renderer.render(RS.scene, cam); }); await sleep(200); await shot('zone');
    // ---- out of the round: the camera goes round whoever I'm watching (Imposter's WATCH orbit), always looking at them
    const orb = await ev(p, () => { const s = T.s(), P = RS.player, Th = RS.THREE, mate = T.mates()[0], foe = T.enemies()[0]; if (!mate || !foe) return { none: true };
      s.hostKill(s.me, foe.id, false); T.step(3.2); if (s.spect !== mate.id) { s.spect = null; while (s.spect !== mate.id && s.F.get(mate.id).alive) { s.doWatch(true); if (!s.spect) break; } }
      const look = () => { const cam = s.viewCam(), h = s.headOf(s.spect, new Th.Vector3()).add({ x: 0, y: -0.3, z: 0 }), f = new Th.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), to = h.clone().sub(cam.position).normalize(); RS.renderer.render(RS.scene, cam); return { p: cam.position.clone(), ang: +(f.angleTo(to) * 57.3).toFixed(1), d: +cam.position.distanceTo(h).toFixed(2) }; };
      const a = look(); P.flatYaw += 1.4; P.flatPitch -= 0.4; for (let i = 0; i < 8; i++) { RS.sim(1 / 30); s.viewCam(); } const b2 = look();
      window.__orb = () => { P.flatYaw += 1.4; P.flatPitch -= 0.4; for (let i = 0; i < 8; i++) { RS.sim(1 / 30); s.viewCam(); } return look(); };
      return { spect: s.spect, mate: mate.id, a: a.ang, b: b2.ang, da: a.d, db: b2.d, moved: +a.p.distanceTo(b2.p).toFixed(2) }; });
    C.ok(!orb.none && orb.spect === orb.mate && orb.moved > 1 && orb.a < 3 && orb.b < 3 && orb.db > 0.25, `phone: watching a team-mate, the camera doesn't go round them while it looks at them: ${JSON.stringify(orb)}`);
    await sleep(200); await shot('spectate1'); await ev(p, () => window.__orb()); await sleep(200); await shot('spectate2');
    // ---- THE BANG: no new shaders, everything back as it was after
    await ev(p, () => { const s = T.s(), A = s.sites.A, R = RS.renderer, X = s.boom; s.spect = null; Object.assign(s.F.get(s.me), { alive: true, hp: 150 }); s.phase = 'live'; T.stand(A.x, A.z + 14); T.aim(A.x, s.floor(A.x, A.z) + 2, A.z); T.clearPops(); RS.sim(1 / 30); const cam = window.__shotCam; cam.fov = 60; cam.near = 0.05; cam.updateProjectionMatrix(); window.__view(11, 2.2); cam.lookAt(A.x, s.floor(A.x, A.z) + 2, A.z); cam.updateMatrixWorld(); R.render(RS.scene, cam);
      window.__bang = { pr0: R.info.programs.length, pk: new Set(R.info.programs.map(q => q.cacheKey)), li0: s.blastLight && s.blastLight.intensity, frames: [], wm0: RS.emoteStats.warmMs, busy: !RS.emoteStats.ready }; s.bomb = { st: 'planted', p: [A.x, A.z] }; s.boomFx = 0; s.explode();
      window.__bang.first = { fire: s.vol.geo.instanceCount, shown: s.vol.mesh.visible };      // (in the picture the frame it goes off, not the one after)
    });
    for (const [i, tt] of [0.05, 0.35, 1.0].entries()) { await ev(p, (tt) => { const s = T.s(), X = s.boom, L = s.blastLight; while (X.t >= 0 && X.t < tt) RS.sim(1 / 30); RS.renderer.render(RS.scene, window.__shotCam);
      window.__bang.frames.push({ t: +X.t.toFixed(2), vis: ['flash', 'shock', 'ring'].filter(k => X[k].visible), fire: s.blastStats().fire, smoke: s.blastStats().smoke, li: L && +(L.intensity / window.__bang.li0).toFixed(2) }); }, tt); await sleep(200); await shot('boom' + (i + 1)); }
    const boom = await ev(p, () => { const s = T.s(), X = s.boom, L = s.blastLight, R = RS.renderer, B = window.__bang; for (let i = 0; i < 400 && (X.t >= 0 || s.lightSet); i++) RS.sim(1 / 30); R.render(RS.scene, window.__shotCam);
      return { first: B.first, frames: B.frames, done: X.t < 0, back: !L || (Math.abs(L.intensity - B.li0) < 1e-6 && !s.lightSet), named: R.info.programs.filter(q => !B.pk.has(q.cacheKey)).map(q => [q.name, (() => { const w = []; RS.scene.traverse(o => { for (const m of [].concat(o.material || [])) { const pr = R.properties.get(m); if (pr.programs && [...pr.programs.values()].includes(q)) { const l = []; for (let n = o; n && l.length < 5; n = n.parent) l.push(n.name || n.type); w.push(l.join(' < ')); } } }); return w.slice(0, 3); })(), q.cacheKey.slice(-120)]), newProgs: R.info.programs.length - B.pr0, light: !!L, warm: +(RS.emoteStats.warmMs - B.wm0).toFixed(3), busy: B.busy }; });
    C.ok(boom.newProgs === 0, `THE BANG built ${boom.newProgs} new shader(s): ${JSON.stringify(boom.named).slice(0, 1200)}`);
    // (they were the background warm-up's (emotes.js: everyone's emote clothes, each one's shaders built as it's finished),
    // landing in the bang now and then: it waits while the bomb goes off (snd.js warmHeld))
    C.ok(boom.warm === 0, `THE BANG: the background warm-up ran through it (${boom.warm}ms${boom.busy ? ', with clothes still to make' : ''}): what it builds lands in the bang`);
    C.ok(boom.first.fire > 4 && boom.first.shown, `THE BANG: no fireball in the frame it went off (only from the next one): ${JSON.stringify(boom.first)}`);
    C.ok(boom.frames[0].vis.length >= 3 && boom.frames[0].fire > 4 && boom.frames[1].smoke > 4 && boom.done && boom.back && (!boom.light || boom.frames[0].li > 1.2), `THE BANG (flash, fireball, ring, smoke, the light) didn't run and settle: ${JSON.stringify(boom)}`);
    C.ok(!p.errors.length, 'phone (teams, shop, spectate, site, bang): page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } catch (e) { C.ok(false, `phone (teams, shop, spectate, site, bang): ${e.message.slice(0, 300)}`); }
  await p.context().close();
}
async function solo(b, C) {
  const p = await soloGame(b, { place: 'garden' });
  // (FOOD WEAPONS off, the default: every bit of the mode's own text written while it plays, kept to look for food in at the end)
  await ev(p, () => { window.__sdText = []; const keep = (n) => { const e = n.nodeType === 1 ? n : n.parentElement; if (e && e.closest('[id^="sd-"]')) window.__sdText.push(n.textContent); };
    new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') keep(m.target); else for (const n of m.addedNodes) keep(n); } }).observe(document.body, { subtree: true, childList: true, characterData: true });
    for (const e of document.querySelectorAll('[id^="sd-"]')) window.__sdText.push(e.textContent); });
  const L = (s) => process.env.VERBOSE && console.log('   ', s);
  try {
    // ---- the shop, round 1
    const pick = await ev(p, () => { const s = T.s(), el = document.getElementById('sd-pick'); return { left: +(s.endsAt - s.clock).toFixed(1), warn: (el.querySelector('.rb .rt small') || {}).textContent, types: el.querySelectorAll('.card .ty').length, tabs: el.querySelectorAll('.tab').length, open: el.classList.contains('on'), cards: el.querySelectorAll('.card').length, tags: el.querySelector('.inf .tg').textContent, eq: el.querySelector('.acts .eq').textContent, money: s.cash[s.me], phase: s.phase, gun: s.my.gun }; });
    C.ok(pick.left >= 9 && pick.left <= 12 && /ENEMIES LIVE IN|PICKING/.test(pick.warn) && pick.types === 13 && pick.tabs === 6, `solo: the buy time (12s), the ENEMIES LIVE countdown or the TYPE tabs: ${JSON.stringify(pick)}`);
    C.ok(pick.open && pick.cards === 13 && /FREE/.test(pick.tags) && !/£/.test(pick.tags) && /EQUIP/.test(pick.eq) && pick.gun === 'ketchup', `solo: the shop isn't open at the start of round 1 with thirteen guns, all free, and EQUIP (just the ketchup pistol to start): ${JSON.stringify(pick)}`);
    await sleep(600);
    { const t = await textProblems(p, '#sd-pick'), bt = await btnProblems(p, '#sd-pick');
      C.ok(!t.length, `phone: the shop's text: ${JSON.stringify(t.slice(0, 3))}`); C.ok(!bt.length, `phone: the shop's buttons: ${JSON.stringify(bt.slice(0, 3))}`); }
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/snd-shop-phone.png' });
    const buy = await ev(p, () => { const s = T.s(), el = document.getElementById('sd-pick'), card = (g) => { if (!s.pickOpen) s.openPicker(); return document.querySelector(`#sd-pick .card[data-g="${g}"]`); }, out = { shut: [] }, buyG = (g) => { card(g).click(); T.step(0.05); out.det = out.det || { sel: card(g).classList.contains('sel'), name: el.querySelector('.inf h2').textContent, bars: el.querySelectorAll('.inf .st > s').length, ty: el.querySelector('.inf .tg .ty').textContent, tab: (el.querySelector('.tab.on') || {}).textContent };
        // (the showcase: under the round's bar and over the gun's card, never under either)
        if (!out.pv) { const v = el.querySelector('.stg').getBoundingClientRect(), rb = el.querySelector('.rb').getBoundingClientRect(), inf = el.querySelector('.inf').getBoundingClientRect();
          out.pv = { view: [v.left, v.top, v.right, v.bottom].map(Math.round), rb: Math.round(rb.bottom), inf: Math.round(inf.top), clear: v.top >= rb.bottom - 1 && v.bottom <= inf.top + 1 && v.height > 150 }; }
        el.querySelector('.acts .eq').click(); out.shut.push(!el.classList.contains('on') && !s.pickOpen); out.pop = out.pop || document.getElementById('sd-pop').textContent; };
      buyG('sausage'); T.step(0.1); card('sausage'); out.dear = { gun: s.my.gun, pr: el.querySelector('.inf .tg').textContent };
      buyG('cheese'); T.step(0.1); out.cheese = { gun: s.my.gun, mag: s.my.mag, reserve: s.my.reserve, cur: card('cheese').classList.contains('cur') };
      buyG('beans'); T.step(0.1); out.beans = { gun: s.my.gun };
      buyG('mustard'); T.step(0.1); card('mustard'); out.brown = { S: s.my.slots.S.g, hud: el.querySelector('.inf .tg').textContent };
      // (INSPECT: just the gun, CLOSE now BACK; BACK: the shop again; CLOSE: shut, the gun you had kept)
      card('mustard').click(); el.querySelector('.ins').click(); out.insp = el.classList.contains('insp') && /BACK/.test(el.querySelector('.acts .x').textContent); el.querySelector('.acts .x').click(); out.back = !el.classList.contains('insp') && s.pickOpen;
      el.querySelector('.acts .x').click(); T.step(0.1); out.closed = !el.classList.contains('on') && !s.pickOpen; out.kept = s.my.slots.S.g; out.shopBtn = !document.querySelector('#sd-ui .guns').hidden; return out; });
    await sleep(500);      // (SHOP straight after EQUIP is the same tap landing twice: it only opens it again after that)
    Object.assign(buy, await ev(p, () => { const s = T.s(), el = document.getElementById('sd-pick'), out = {}; T.press('#sd-ui .guns'); out.reopen = el.classList.contains('on') && s.pickOpen; T.rich();
      el.querySelector('.card[data-g="monstor"]').click(); T.step(0.05); el.querySelector('.acts .eq').click(); out.shut5 = !el.classList.contains('on') && !s.pickOpen; T.step(0.1); out.monstor = { gun: s.my.gun, mag: s.my.mag }; s.closePicker(); return out; }));
    { const sp = await ev(p, () => { const P = RS.player, b = document.getElementById('btn-sprint'); P.sprint = true; T.step(0.05); const on = b.textContent; P.sprint = false; T.step(0.05); return [on, b.textContent]; });
      C.ok(/SPRINTING/.test(sp[0]) && !/SPRINTING/.test(sp[1]), `solo: the SPRINT button doesn't follow the player's sprint: ${JSON.stringify(sp)}`); }
    C.ok(buy.shut.length === 4 && buy.shut.every(Boolean) && buy.shut5, `solo: EQUIP didn't close the whole shop: ${JSON.stringify([buy.shut, buy.shut5])}`);
    C.ok(buy.pv && buy.pv.clear, `solo: the showcase isn't between the round's bar and the gun's card: ${JSON.stringify(buy.pv)}`);
    C.ok(!/£/.test(buy.pop || ''), `solo: the gun's pop still shows a price: ${buy.pop}`);
    C.ok(buy.dear.gun === 'sausage' && !/£/.test(buy.dear.pr) && /FREE/.test(buy.dear.pr), `solo: the sniper wasn't free to take (every gun's free now): ${JSON.stringify(buy.dear)}`);
    C.ok(buy.cheese.gun === 'cheese' && buy.cheese.mag === 30 && buy.cheese.reserve === 120 && buy.cheese.cur, `solo: taking the SMG: ${JSON.stringify(buy.cheese)}`);
    C.ok(buy.beans.gun === 'beans', `solo: swapping it for the shotgun: ${JSON.stringify(buy.beans)}`);
    C.ok(buy.brown.S === 'mustard' && !/£/.test(buy.brown.hud), `solo: a sidearm as well (no money shown): ${JSON.stringify(buy.brown)}`);
    C.ok(buy.det && buy.det.sel && buy.det.bars === 5 && /SNIPER/.test(buy.det.ty) && /SNIPER/.test(buy.det.tab) && /SNIPER/.test(buy.det.name) && buy.insp && buy.back, `solo: tapping a card didn't show it (its type, name, five stat bars), or INSPECT / BACK: ${JSON.stringify([buy.det, buy.insp, buy.back])}`);
    C.ok(buy.closed && buy.kept === 'mustard' && buy.shopBtn && buy.reopen, `solo: CLOSE didn't close the shop (keeping the guns), or SHOP didn't open it again: ${JSON.stringify(buy)}`);
    C.ok(buy.monstor.gun === 'monstor' && buy.monstor.mag === 30, `solo: the rifle: ${JSON.stringify(buy.monstor)}`);
    // ---- live: shooting a bot stood in front of me
    // (GO held for a slow phone: WAITING FOR and the longest it can say, on the shop's bar and on the one at the top with the shop shut, nothing cut or on top of anything)
    for (const w of ['THE ENEMIES', 'MWMWMWMWMWMW']) for (const open of [true, false]) { const seen = await ev(p, ([w, open]) => { const s = T.s(); Object.defineProperty(s, 'goWait', { configurable: true, get: () => w, set() {} }); if (open) { if (!s.pickOpen) s.openPicker(); } else s.closePicker(); s.H.ends = s.clock + 9; T.step(0.5);
        const e = document.querySelector(open ? '#sd-pick .rb .rt small' : '#sd-top .mid small'), r = e && e.getBoundingClientRect(), box = document.querySelector(open ? '#sd-pick .rb' : '#sd-top').getBoundingClientRect(); return { t: e && e.textContent, cut: !!e && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible', l: r && Math.round(r.left), r: r && Math.round(r.right), bl: Math.round(box.left), br: Math.round(box.right), W: innerWidth }; }, [w, open]);
      const tp = await textProblems(p, open ? '#sd-pick' : '#sd-ui'); console.log('  snd waiting:', JSON.stringify(seen), JSON.stringify(tp.slice(0, 3))); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + `/snd-wait-${open ? 'shop' : 'top'}-${w.length}.png` });
      C.ok(seen.t === 'WAITING FOR ' + w && !seen.cut && seen.l >= 0 && seen.r <= seen.W && seen.bl >= 0 && seen.br <= seen.W && !tp.length, `solo: WAITING FOR ${w} doesn't fit (${open ? 'the shop' : 'the top bar'}): ${JSON.stringify([seen, tp.slice(0, 3)])}`); }
    await ev(p, () => { const s = T.s(); delete s.goWait; s.goWait = ''; s.closePicker(); s.H.ends = s.clock + 9; T.step(0.2); });
    const nd = await everybodyDrawn(p); C.ok(!nd, `solo: ${nd} bots never drawn`);
    const shoot = await ev(p, () => { const s = T.s(); s.closePicker(); s.botsFrozen = true; s.H.ends = s.clock; T.step(0.8); const me = s.mine();
      const e = T.target(6), head = s.headOf(e.id, new RS.THREE.Vector3());
      const mag0 = s.my.mag, hp0 = e.hp; T.press('#sd-ui .fire'); T.step(0.05);
      const one = { mag: s.my.mag, hp: e.hp, hm: document.getElementById('sd-hm').className };
      // a headshot does more than a body shot
      T.aim(head.x, head.y - 0.05, head.z); s.my.nextShot = 0; const hpA = e.hp; s.fire(); T.step(0.05); const hsD = hpA - e.hp;
      // keep shooting till it's down
      let n = 0; while (e.alive && n++ < 40) { T.aim(head.x, head.y - 0.5, head.z); s.my.nextShot = 0; if (s.my.mag <= 0) { s.my.mag = 30; s.my.reloadEnd = 0; s.my.rl = null; } s.fire(); T.step(0.05); }
      return { phase: s.phase, mag0, ...one, hp0, bodyD: hp0 - one.hp, hsD, dead: !e.alive, k: me.k, feed: document.getElementById('sd-feed').textContent, name: e.name, cash: s.cash[s.me] }; });
    const lock = await ev(p, () => { const s = T.s(); s.openPicker(); T.step(0.1); return { phase: s.phase, open: document.getElementById('sd-pick').classList.contains('on'), btn: !document.querySelector('#sd-ui .guns').hidden }; });
    C.ok(lock.phase === 'live' && !lock.open && !lock.btn, `solo: the shop opened (or its button showed) once the round was live: ${JSON.stringify(lock)}`);
    C.ok(shoot.phase === 'live', `solo: the round didn't go live: ${shoot.phase}`);
    C.ok(shoot.mag === shoot.mag0 - 1, `solo: FIRE didn't use a round: ${shoot.mag0} -> ${shoot.mag}`);
    C.ok(shoot.bodyD > 15 && shoot.bodyD < 30, `solo: a body shot with the MONSTER AR did ${shoot.bodyD} damage`);
    C.ok(/on/.test(shoot.hm), `solo: no hit marker: "${shoot.hm}"`);
    C.ok(shoot.hsD > shoot.bodyD * 1.5, `solo: a headshot (${shoot.hsD}) isn't much more than a body shot (${shoot.bodyD})`);
    C.ok(shoot.dead && shoot.k >= 1 && shoot.feed.includes(shoot.name.replace(/^\uE027 /, '\uE027')), `solo: shooting the bot down didn't count as a kill in the feed: ${JSON.stringify({ dead: shoot.dead, k: shoot.k, feed: shoot.feed })}`);

    L('shoot ' + JSON.stringify(shoot));
    // ---- moving: CROUCH (slower, steadier, lower), SPRINT (no shooting); the site markers; scoped in (no HUD); THE MAP
    const mv = await ev(p, () => { const s = T.s(), P = RS.player, G = s.curG(), out = {}; s.loadGun('monstor'); s.my.drawEnd = 0; T.step(0.2);
      const sp0 = P.speedMul, spr0 = s.spreadNow(G), h0 = P.camLift || 0; T.press('#btn-crouch'); T.step(0.5);
      out.crouch = { on: !!s.my.crouch, speed: +(P.speedMul / sp0).toFixed(2), spread: s.spreadNow(G) < spr0, lower: (P.camLift || 0) < h0 - 0.3, btn: document.getElementById('btn-crouch').classList.contains('on') };
      T.press('#btn-crouch'); T.step(0.5); out.up = !s.my.crouch && Math.abs(P.camLift || 0) < 0.05;
      P.sprint = true; s.my.nextShot = 0; const m0 = s.my.mag; s.fire(); T.step(0.1); out.sprintFired = m0 - s.my.mag; P.sprint = false;
      out.marks = [...document.querySelectorAll('#sd-marks div b')].map(b => b.textContent);
      // the map: the small one on screen, the big one with you, both sites and the spawns on it
      const mini = document.getElementById('mm-mini'); out.map = { plan: !!(RS.room.plan && RS.room.plan.cv.width > 100), mini: !!mini && mini.classList.contains('on') && mini.getBoundingClientRect().width > 50 }; mini.click(); T.step(0.2);
      const mk = s.mapMarks(); out.map.full = document.getElementById('mm-full').classList.contains('on'); out.map.kinds = [...new Set(mk.map(m => m.k))].sort().join(','); out.map.sites = mk.filter(m => m.k === 'site').map(m => m.t).join('');
      out.map.foes = mk.filter(m => m.k === 'foe' || (m.id && T.enemies().some(e => e.id === m.id))).length; out.map.mates = mk.filter(m => m.k === 'mate').length;
      return out; });
    C.ok(mv.crouch.on && mv.crouch.speed === 0.5 && mv.crouch.spread && mv.crouch.lower && mv.crouch.btn && mv.up, `solo: CROUCH (half speed, tighter spread, the camera lower, the button lit) or standing up again: ${JSON.stringify(mv)}`);
    C.ok(mv.sprintFired === 0, `solo: fired while sprinting: ${JSON.stringify(mv)}`);
    C.ok(mv.marks.includes('A') && mv.marks.includes('B'), `solo: no A / B markers on screen: ${JSON.stringify(mv.marks)}`);
    C.ok(mv.map.plan && mv.map.mini && mv.map.full && /me/.test(mv.map.kinds) && /site/.test(mv.map.kinds) && /spawn/.test(mv.map.kinds) && mv.map.sites === 'AB' && mv.map.foes === 0, `solo: THE MAP (the small one, the big one, you, the sites, the spawns, no enemies): ${JSON.stringify(mv.map)}`);
    { const t = await textProblems(p, '#mm-full'), bt = await btnProblems(p, '#mm-full'); C.ok(!t.length && !bt.length, `phone: the big map: ${JSON.stringify([...t, ...bt].slice(0, 3))}`); }
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/snd-map-phone.png' });
    const sc = await ev(p, () => { const s = T.s(); document.querySelector('#mm-full .x').click(); const closed = !document.getElementById('mm-full').classList.contains('on'); s.loadGun('sausage'); s.my.drawEnd = 0; s.my.ads = true; T.step(0.8);
      const vis = (q) => { const e = document.querySelector(q); return !!e && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none'; };
      const out = { closed, scoped: !!s.my.scoped, body: document.body.classList.contains('sd-scoped'), top: vis('#sd-top'), ammo: vis('#sd-ammo'), mini: vis('#mm-mini'), marks: vis('#sd-marks'), scope: document.getElementById('sd-scope') ? document.getElementById('sd-scope').classList.contains('on') : null, fire: vis('#sd-ui .fire') };
      s.my.ads = false; T.step(0.8); out.back = !document.body.classList.contains('sd-scoped') && vis('#sd-top'); s.loadGun('monstor'); return out; });
    C.ok(sc.closed && sc.scoped && sc.body && !sc.top && !sc.ammo && !sc.mini && !sc.marks && sc.fire && sc.back, `solo: scoped in, the HUD didn't all go (FIRE stays), or didn't come back: ${JSON.stringify(sc)}`);
    // ---- getting hurt: health (no armour: nothing soaks a hit up), the arc, the red edge
    const hurt = await ev(p, () => { const s = T.s(), me = s.mine(), e = T.enemies()[0], P = RS.player, from = new RS.THREE.Vector3(P.head.x + 4, 1.5, P.head.z);
      s.hostDamage('me', e.id, 30, false, from); T.step(0.05); const a = { hp: me.hp, arcs: document.querySelectorAll('#sd-dir .arc').length, flash: document.getElementById('sd-flash').className };
      s.hostDamage('me', e.id, 40, false, from); T.step(0.05); const b = { hp: me.hp };
      me.hp = 60; s.hostDamage('me', e.id, 50, false, from); T.step(0.1); const box = JSON.stringify(RS.hudExtras());
      return { ...a, b, low: document.getElementById('sd-vig').classList.contains('on'), hp2: me.hp, box, cash: s.cash[s.me] ?? 0 }; });
    C.ok(hurt.hp === 120 && hurt.arcs >= 1 && /on/.test(hurt.flash), `solo: a 30 hit didn't leave 120 health with the red flash and a direction arc: ${JSON.stringify(hurt)}`);
    C.ok(hurt.b.hp === 80, `solo: a 40 hit didn't take 40 (nothing soaks it up): ${JSON.stringify(hurt.b)}`);
    C.ok(hurt.low, `solo: no low health red edge at ${hurt.hp2} health`);
    C.ok(/"box"/.test(hurt.box) && hurt.box.includes(`"big":"${Math.ceil(hurt.hp2)}"`) && hurt.box.includes(`"sub":"£${Math.round(hurt.cash).toLocaleString('en-GB')}"`) && !/ARMOUR/.test(hurt.box), `solo: the top-left box doesn't show health and money (and nothing about armour): ${hurt.box}`);
    // ---- reload: the button, an empty gun (click, reloads itself), nothing spare
    const rl = await ev(p, () => { const s = T.s(); s.loadGun('monstor'); s.my.drawEnd = 0; s.my.mag = 7; s.my.reserve = 40; s.my.reloadEnd = 0; T.press('#sd-ui .reload'); const started = !!s.my.reloadEnd; const len = s.my.reloadLen; T.step(len + 0.1);
      const a = { started, len: +len.toFixed(2), mag: s.my.mag, reserve: s.my.reserve, hud: document.querySelector('#sd-ammo .num').textContent, mode: document.querySelector('#sd-ammo small').textContent };
      s.my.mag = 0; s.my.nextShot = 0; s.fire(); T.step(0.3); const auto = !!s.my.reloadEnd; T.step(2.5);
      s.my.mag = 0; s.my.reserve = 0; s.my.reloadEnd = 0; s.my.rl = null; s.my.nextShot = 0; s.fire(); T.step(0.1); const none = { reloading: !!s.my.reloadEnd, need: document.querySelector('#sd-ui .reload').className, pop: document.getElementById('sd-pop').textContent };
      // the ammo box: a tap flicks the fire mode
      s.my.reserve = 50; s.my.mag = 30; const cur0 = s.my.cur; T.press('#sd-ammo'); T.step(0.6); const swapped = s.my.cur !== cur0; T.press('#sd-ammo'); T.step(0.6); s.cycleMode(); const mode2 = s.fireMode();
      return { ...a, auto, none, mode2, swapped }; });
    C.ok(rl.started && rl.len > 2.1 && rl.len < 2.5 && rl.mag === 30 && rl.reserve === 17, `solo: RELOAD (2.3s) didn't refill 7 -> 30 from 40 spare: ${JSON.stringify(rl)}`);
    C.ok(/30\s*\/\s*17/.test(rl.hud) && rl.mode === 'RIFLE', `solo: the ammo HUD says "${rl.hud}" (${rl.mode}) not 30 / 17, RIFLE (just the type)`);
    C.ok(rl.auto, 'solo: firing an empty gun didn\'t start a reload');
    C.ok(!rl.none.reloading && /click|ammo/i.test(rl.none.pop), `solo: an empty gun with nothing spare: ${JSON.stringify(rl.none)}`);
    C.ok(rl.swapped && rl.mode2 === 'burst', `solo: tapping the ammo box didn't swap guns (no SWAP button now), or the fire mode didn't flick to burst: ${JSON.stringify([rl.swapped, rl.mode2])}`);
    // ---- both pick-ups, laid in front of me (the ammo box and the health kit: nothing else any more)
    const pk = await ev(p, () => { const s = T.s(), me = s.mine(), out = {}; for (const q of s.pk) { q.on = false; q.back = 0; }      // (the map's own pick-ups out of the way: one by the spot I'm testing on was taken too)
      const lay = (k) => { const at = T.ahead(2.5), q = { k, x: at[0], z: at[1], y: s.floor(at[0], at[1]), on: true, back: 0 }; s.pk.push(q); return s.pk.length - 1; };
      const grab = (k) => { const i = lay(k), q = s.pk[i]; T.stand(q.x, q.z); T.step(0.3); const got = !q.on; T.stand(q.x + 0.01, q.z); return got; };
      s.loadGun('monstor'); s.my.reserve = 0; out.ammo = [grab('ammo'), s.my.reserve];
      me.hp = 40; out.burger = [grab('burger'), me.hp, document.getElementById('sd-pop').textContent]; me.hp = 150; out.fullFood = (() => { const i = lay('burger'), q = s.pk[i]; T.stand(q.x, q.z); T.step(0.3); const left = q.on; q.on = false; return left; })();
      out.chips = JSON.stringify(RS.hudExtras().box.chips.map(c => c.t));
      // an older host's perk, stab vest or kebab (kinds this game doesn't have): they keep their places (so the host's numbers
      // still match), aren't drawn or taken, and the host's word that someone took one, or an older guest asking for one, breaks nothing
      const at = T.ahead(2.5), errs = []; const onErr = (e) => errs.push(String(e.message || e)); addEventListener('error', onErr);
      try { s.layPicks([['ammo', at[0] + 3, at[1]], ['p_speed', at[0], at[1]], ['kebab', at[0] + 1, at[1]], ['armour', at[0], at[1] + 1], ['constructor', at[0] - 2, at[1]], ['__proto__', at[0], at[1] - 2]]);
        const sp0 = RS.player.speedMul, hp0 = (me.hp = 90);
        T.stand(at[0], at[1]); T.step(0.4); out.old = { n: s.pk.length, kinds: s.pk.map(q => q.k).join(','), on: s.pk.map(q => q.on ? 1 : 0).join('') };
        s.got({ i: 1, by: s.me, k: 'p_speed', hp: 90 }); s.got({ i: 2, by: T.enemies()[0].id, k: 'kebab', hp: 150 }); s.hostTake(s.me, 3); T.step(0.2);
        out.old.after = s.pk.map(q => q.on ? 1 : 0).join(''); out.old.hp = me.hp; out.old.hp0 = hp0; out.old.speed = +(RS.player.speedMul / sp0).toFixed(2); out.old.drawn = s.pkMesh.p_speed || s.pkMesh.kebab || s.pkMesh.armour ? 'yes' : 'no';
      } catch (e) { errs.push(String(e && e.message || e)); } removeEventListener('error', onErr); out.old.errs = errs;
      return out; });
    C.ok(pk.ammo[0] && pk.ammo[1] === 90, `solo: the ammo box: ${JSON.stringify(pk.ammo)}`);
    C.ok(pk.burger[0] && pk.burger[1] === 90 && /\+50/.test(pk.burger[2]), `solo: the health kit didn't heal 40+50: ${JSON.stringify(pk.burger)}`);
    C.ok(pk.fullFood, 'solo: a health kit was used up at full health');
    C.ok(JSON.parse(pk.chips).every((c, i) => i === 0 || /BOMB/.test(c)), `solo: the box has more than the ammo (and the bomb) chips: ${pk.chips}`);
    C.ok(pk.old && pk.old.n === 6 && pk.old.on === '111111' && pk.old.after === '100111' && pk.old.hp === 90 && pk.old.speed === 1 && pk.old.drawn === 'no' && !pk.old.errs.length,
      `solo: an older host's perk / kebab / stab vest pick-ups, or a made-up kind (kept in place, never drawn, taken or acted on; nothing throws): ${JSON.stringify(pk.old)}`);
    L('pick-ups ' + JSON.stringify(pk));
    // ---- the scoreboard (held on the score bar): everyone, my kill, an assist
    const sb = await ev(p, () => { const s = T.s(), me = s.mine(), e = T.enemies()[0], mate = T.mates()[0];
      s.hostDamage(e.id, s.me, 40, 0); s.hostKill(e.id, mate.id, false); T.step(0.1);
      const bar = document.querySelector('#sd-top .bar'); bar.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 9, isPrimary: true })); T.step(0.1);
      const el = document.getElementById('sd-board'), rows = el.querySelectorAll('tr.R, tr.B').length, mine = el.querySelector('tr.me'); return { on: el.classList.contains('on'), rows, F: s.F.size, a: me.a, cells: mine ? [...mine.querySelectorAll('td')].map(td => td.textContent) : [], feed: document.getElementById('sd-feed').textContent, bots: el.querySelectorAll('.bt').length }; });
    C.ok(sb.on && sb.rows === sb.F && sb.bots === sb.F - 1, `solo: holding the score bar didn't show everyone on the scoreboard (bots tagged): ${JSON.stringify(sb)}`);
    C.ok(sb.a === 1 && sb.cells[1] === '1' && sb.cells[4] === '1' && /\+ /.test(sb.feed), `solo: the scoreboard's kills / money (and the assist counted), or the assist in the feed: ${JSON.stringify(sb)}`);
    { const t = await textProblems(p, '#sd-board'); C.ok(!t.length, `phone: the scoreboard's text: ${JSON.stringify(t.slice(0, 3))}`); }
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/snd-board-phone.png' });
    const sbOff = await ev(p, () => { document.querySelector('#sd-top').dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 9 })); return document.getElementById('sd-board').classList.contains('on'); });
    C.ok(!sbOff, 'solo: letting go of the score bar didn\'t hide the scoreboard');
    // ---- the bomb: carried by me (attacking), planted at A with the beeping speeding up
    const plant = await ev(p, () => { const s = T.s(), me = s.mine(); s.att = me.team; s.H.att = me.team; s.hostBomb({ st: 'carried', id: 'me' }); T.stand(s.M.A[0], s.M.A[1]); T.step(0.2);
      const shown = !document.querySelector('#sd-ui .act').hidden, label = document.querySelector('#sd-ui .act').textContent; T.press('#sd-ui .act', false); T.step(1.5); const mid = s.bomb.st, prog = document.getElementById('sd-prog').classList.contains('on'), inHands = !!(s.vm && s.vm.userData.actG.visible); T.step(2.0); T.release('#sd-ui .act'); T.step(0.1);
      return { shown, label, mid, prog, inHands, st: s.bomb.st, site: s.bomb.s, left: +(s.bombAt - s.clock).toFixed(1), gaps: [40, 20, 5, 1].map(l => +s.beepGap(l).toFixed(2)), top: document.getElementById('sd-top').textContent, face: s.faceWas }; });
    C.ok(plant.shown && /PLANT/.test(plant.label) && plant.mid === 'carried' && plant.prog && plant.inHands, `solo: PLANT wasn't offered at the site (the bomb in my hands), or it planted too soon: ${JSON.stringify(plant)}`);
    C.ok(plant.st === 'planted' && plant.site === 'A' && plant.left > 35 && plant.left <= 40 && /^00:\d\d$/.test(plant.face), `solo: holding PLANT for 3.2s didn't plant at A (with the seconds on its clock): ${JSON.stringify(plant)}`);
    C.ok(plant.gaps.every((g, i) => i === 0 || g < plant.gaps[i - 1]) && plant.gaps[0] > 0.9 && plant.gaps[3] < 0.2, `solo: the beeping doesn't speed up: ${plant.gaps}`);
    // ...it goes off: attackers win, everyone near it is out
    const boom = await ev(p, () => { const s = T.s(), me = s.mine(), sc0 = { ...s.sc }; s.cash[s.me] = s.H.cash[s.me] = 2000; const c0 = 2000; s.H.bombEnds = s.clock; T.step(0.2); const film = s.rep.busy(); s.rep.stop(); T.step(0.1); return { film, st: s.bomb.st, phase: s.phase, win: s.lastEnd && s.lastEnd.win, why: s.lastEnd && s.lastEnd.why, mine: me.team, dead: !me.alive, sc0, sc: { ...s.sc }, earned: s.cash[s.me] - c0, splash: (RS.opening.on ? RS.opening.said : '') + ' ' + document.querySelector('#rs-words small').textContent }; });
    C.ok(boom.st === 'boom' && boom.phase === 'post' && boom.win === boom.mine && boom.why === 'boom' && boom.dead && boom.film, `solo: the bomb going off: ${JSON.stringify(boom)}`);
    C.ok(/ROUND WON/.test(boom.splash) && /Best in it/.test(boom.splash) && !/£/.test(boom.splash), `solo: the round win's words, once its film's over: ${JSON.stringify(boom)}`);
    // ---- round 2: the shop again (I went down: my guns are gone); this time I defend: a bot carries, it's dropped, a bot plants, I defuse
    const r2 = await ev(p, () => { const s = T.s(); RS.player.sprint = true; T.step(0.1); const sprBefore = document.getElementById('btn-sprint').textContent; T.step(8, 1 / 10); return { sprBefore, spr: RS.player.sprint, sprBtn: document.getElementById('btn-sprint').textContent, phase: s.phase, round: s.round, pick: document.getElementById('sd-pick').classList.contains('on'), alive: s.mine().alive, hp: s.mine().hp, P: s.my.slots.P && s.my.slots.P.g, gun: s.my.gun, cash: s.cash[s.me] }; });
    C.ok(/SPRINTING/.test(r2.sprBefore) && !r2.spr && !/SPRINTING/.test(r2.sprBtn), `solo: a sprint carried into the next round (player or SPRINT button): ${JSON.stringify([r2.sprBefore, r2.spr, r2.sprBtn])}`);
    C.ok(r2.round === 2 && r2.phase === 'buy' && r2.pick && r2.alive && r2.hp === 150, `solo: round 2 didn't start with everyone back and the shop open: ${JSON.stringify(r2)}`);
    C.ok(!r2.P && r2.gun === 'ketchup', `solo: going down didn't lose me my guns: ${JSON.stringify(r2)}`);
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/snd-shop2-phone.png' });
    const def = await ev(p, () => { const s = T.s(), me = s.mine(); s.closePicker(); s.H.ends = s.clock; T.step(0.1); s.att = me.team === 'R' ? 'B' : 'R'; s.H.att = s.att;
      // a bot's carrying it: shot down, the bomb drops where it fell
      const car = T.enemies()[0]; s.hostBomb({ st: 'carried', id: car.id }); s.hostKill(car.id, 'me', false); T.step(0.05); const dropped = s.bomb.st;
      s.hostBomb({ st: 'planted', id: car.id, p: [s.M.B[0], s.M.B[1]], s: 'B', left: 40 }); s.H.bombEnds = s.clock + 40;
      // a bot on my side defusing first: it lies down at the bomb, a laptop in front of it, then gets back up
      const mb = T.mates().find(f => f.bot), bb = mb && s.bots.get(mb.id), fy = s.floor(s.M.B[0], s.M.B[1]); let bot = null;
      if (bb) { s.botsFrozen = true; bb.x = s.M.B[0] - 1.2; bb.z = s.M.B[1]; mb.acting = 'defuse'; T.step(0.8); const av = s.avatar(mb.id), r = av && av.c.rag, gm = s.rGuns.get(mb.id);
        bot = { prone: !!(av && av.prone), k: av && av.proneK, hips: r && +(r.parts.pelvis.body.position.y - fy).toFixed(2), head: r && +(r.parts.head.body.position.y - fy).toFixed(2), lap: s.laptops.filter(l => l.visible).length, gun: !!(gm && gm.visible) };
        mb.acting = null; T.step(0.6); bot.up = !!av && !av.prone && !(av.proneK > 0); bb.x -= 3; }      // (held still: let go at a planted bomb, it'd start defusing again)
      // (and all of them still held till round 4: loose, the ones guarding the bomb shot me off it in 38 of 96 goes, the round went the
      // other way and rounds 3 and 4 failed with it. This is about the defusing, not getting out alive)
      s.botsFrozen = true;
      T.stand(s.M.B[0] + 0.3, s.M.B[1]); T.step(0.2);
      const label = document.querySelector('#sd-ui .act').textContent, shown = !document.querySelector('#sd-ui .act').hidden; T.press('#sd-ui .act', false); T.step(3); const mid = s.bomb.st, me2 = { k: +s.my.proneK.toFixed(2), lift: +RS.player.camLift.toFixed(2), lap: s.laptops.filter(l => l.visible).length, vm: !!(s.vm && s.vm.visible) }; T.step(3.8); T.release('#sd-ui .act');
      T.step(0.5); me2.after = +RS.player.camLift.toFixed(2); return { dropped, shown, label, mid, st: s.bomb.st, phase: s.phase, win: s.lastEnd && s.lastEnd.win, why: s.lastEnd && s.lastEnd.why, mine: me.team, bot, me2 }; });
    C.ok(def.dropped === 'dropped', `solo: the carrier going down didn't drop the bomb: ${def.dropped}`);
    C.ok(def.bot && def.bot.prone && def.bot.k > 0.9 && def.bot.hips < 0.35 && def.bot.head < 0.7 && def.bot.lap === 1 && !def.bot.gun && def.bot.up, `solo: a bot defusing isn't lying at the bomb with a laptop (and up again after): ${JSON.stringify(def.bot)}`);
    C.ok(def.me2.k > 0.9 && def.me2.lift < -1 && def.me2.lap >= 1 && !def.me2.vm && def.me2.after > -0.6, `solo: defusing, my view isn't down on the floor at the laptop (or didn't come back up): ${JSON.stringify(def.me2)}`);
    C.ok(def.shown && /DEFUSE/.test(def.label) && def.mid === 'planted' && def.st === 'defused' && def.win === def.mine && def.why === 'defused', `solo: defusing: ${JSON.stringify(def)}`);
    // ---- round 3: a dropped bomb picked up by walking over it (attacking); then the defenders wiped out
    const r3 = await ev(p, () => { const s = T.s(), me = s.mine(); T.step(8, 1 / 10); s.closePicker(); s.att = me.team; s.H.att = me.team; s.H.ends = s.clock; T.step(0.1);
      const at = T.ahead(3); s.hostBomb({ st: 'dropped', p: [at[0], at[1]] }); T.step(0.1); T.stand(at[0], at[1]); T.step(0.8); const carry = s.bomb.st === 'carried' && s.bomb.id === 'me';
      for (const e of T.enemies()) s.hostKill(e.id, 'me', false); T.step(0.1); return { round: s.round, carry, phase: s.phase, why: s.lastEnd && s.lastEnd.why, win: s.lastEnd && s.lastEnd.win, mine: me.team, att: s.att, multi: document.querySelector('#sd-kill b').textContent }; });
    C.ok(r3.round === 3 && r3.carry, `solo: walking over the dropped bomb didn't pick it up: ${JSON.stringify(r3)}`);
    C.ok(r3.phase === 'post' && r3.why === 'wiped' && r3.win === r3.mine, `solo: wiping out the defenders didn't win the round: ${JSON.stringify(r3)}`);
    C.ok(/ACE|FOUR|QUAD|TRIPLE/i.test(r3.multi), `solo: no multi-kill for the wipe: ${JSON.stringify(r3)}`);
    // ---- round 4: half time (the sides swap, the money's back to the start), time runs out with no plant: the defenders win
    const r4 = await ev(p, () => { const s = T.s(), att3 = s.att; s.botsFrozen = false; T.step(8, 1 / 10); s.closePicker(); const att4 = s.H.att, cash = s.cash[s.me]; s.H.ends = s.clock; T.step(0.1); s.H.ends = s.clock; T.step(0.1);
      return { round: s.round, att3, att4, cash, why: s.lastEnd && s.lastEnd.why, win: s.lastEnd && s.lastEnd.win, sc: { ...s.sc } }; });
    C.ok(r4.round === 4 && r4.att4 !== r4.att3 , `solo: the sides didn't swap at half time: ${JSON.stringify(r4)}`);
    C.ok(r4.why === 'time' && r4.win !== r4.att4, `solo: running the clock out didn't win it for the defenders: ${JSON.stringify(r4)}`);
    // ---- on to the end: the match, the scoreboard, the receipt
    const end = await ev(p, async () => { const s = T.s(); for (let r = 0; r < 6 && s.phase !== 'over'; r++) { T.step(8, 1 / 10); if (s.phase === 'over') break; s.closePicker(); s.H.ends = s.clock; T.step(0.1); for (const e of T.enemies()) s.hostKill(e.id, 'me', false); T.step(0.1); }
      const over = s.phase, board = getComputedStyle(document.getElementById('sd-end')).display !== 'none'; T.step(7, 1 / 10); return { over, board, sc: s.sc, win: s.win, receipt: document.body.classList.contains('gameover'), lines: s.summary().map(l => l.join(' ')).join(' | '), running: RS.director.running }; });
    C.ok(end.over === 'over' && Math.max(end.sc.R, end.sc.B) === end.win && end.board, `solo: the match didn't end at ${end.win} rounds with the final scoreboard up: ${JSON.stringify(end)}`);
    C.ok(end.receipt && /SEARCH & DESTROY/.test(end.lines) && /KILLS \/ DEATHS \/ ASSISTS/.test(end.lines) && /ROUND MVPS/.test(end.lines), `solo: no receipt at the end: ${JSON.stringify(end)}`);
    L('end ' + JSON.stringify(end));
    { const food = await ev(p, (re) => { const r = new RegExp(re, 'i'), all = [...window.__sdText, ...[...document.querySelectorAll('[id^="sd-"]')].map(e => e.textContent)]; return { n: all.length, bad: [...new Set(all.filter(t => r.test(t)).map(t => t.trim().slice(0, 80)))].slice(0, 4) }; }, FOOD_RE);
      C.ok(food.n > 50 && !food.bad.length, `solo: food in Search & Destroy's text with FOOD WEAPONS off: ${JSON.stringify(food)}`); }
    C.ok(!p.errors.length, 'solo: page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } catch (e) { C.ok(false, `solo: ${e.message.slice(0, 400)}`); }
  await p.context().close();
  // ---- the phone's HUD (a fresh game): live with a primary, a gun to take, then out (the recap, the look at who got you) and watching
  const q = await soloGame(b, { place: 'pub' });
  try {
    const nd = await everybodyDrawn(q); C.ok(!nd, `phone: ${nd} bots never drawn`);
    await ev(q, () => { const s = T.s(); T.rich(); s.pickGun('monstor'); s.closePicker(); s.botsFrozen = true; s.H.ends = s.clock; T.step(0.5); const h = RS.player.head; s.hostDrop('baguette', h.x + 0.4, h.z); T.step(0.2); });
    await sleep(3500); await ev(q, () => { T.clearPops(); T.step(0.3); });
    const t = await textProblems(q), bt = await btnProblems(q, '#sd-ui');
    C.ok(!t.length, `phone: text on text in the game: ${JSON.stringify(t.slice(0, 3))}`); C.ok(!bt.length, `phone: the game's buttons: ${JSON.stringify(bt.slice(0, 3))}`);
    const big = await ev(q, () => { const r = (s) => document.querySelector(s).getBoundingClientRect(); return { fire: r('#sd-ui .fire').width, reload: r('#sd-ui .reload').width, stick: r('#stick').right, rl: r('#sd-ui .reload').left, swap: !document.querySelector('#sd-ui .swap').hidden, aim: !document.querySelector('#sd-ui .aim').hidden, take: document.querySelector('#sd-ui .act').textContent }; });
    C.ok(big.fire >= 80 && big.reload >= 54 && big.rl > big.stick, `phone: FIRE and RELOAD too small or over the joystick: ${JSON.stringify(big)}`);
    C.ok(!big.swap && big.aim && /TAKE/.test(big.take), `phone: no SWAP button (the ammo box swaps), AIM and TAKE (a gun on the floor) aren't all there: ${JSON.stringify(big)}`);
    if (process.env.SHOTS) { await q.screenshot({ path: process.env.SHOTS + '/snd-hud-phone.png' }); }
    const dd = await ev(q, () => { const s = T.s(), e = T.enemies()[0]; s.hostDamage('me', e.id, 30, 0); s.hostKill('me', e.id, true); T.step(0.5); return { cam: !!s.deathCam && !!s.viewCam(), rec: (RS.opening.on ? RS.opening.said : ''), face: !!document.querySelector('#rs-words .face img'), mid: (b => b && b.y0 < innerHeight / 2 && b.y1 > innerHeight / 2)(RS.opening.box()) }; });
    C.ok(dd.cam && /YOU’RE OUT/.test(dd.rec) && /got you in the head/.test(dd.rec) && dd.face, `phone: going down didn't show who got me (their face, how, and a look at them): ${JSON.stringify(dd)}`);
    await sleep(3500); await ev(q, () => { T.clearPops(); T.step(3); });
    const dead = await ev(q, () => ({ watch: !document.querySelector('#sd-ui .watch').hidden, fire: !document.querySelector('#sd-ui .fire').hidden, spect: T.s().spect, cam: !!T.s().viewCam(), deathCam: !!T.s().deathCam }));
    C.ok(dead.watch && !dead.fire && dead.spect && dead.cam && !dead.deathCam, `phone: out of the round, not watching a team-mate: ${JSON.stringify(dead)}`);
    // over the shoulder: the watched player's tag hidden, and no tag right by the camera (another team-mate stood there)
    const tags = await ev(q, () => { const s = T.s(), cam = s.viewCam(), other = T.mates().find(m => m.id !== s.spect && m.alive && s.bots.get(m.id)); if (other && cam) { const b = s.bots.get(other.id); b.x = cam.position.x + 0.3; b.z = cam.position.z; } T.step(0.3);
      const c2 = s.viewCam(), v = new RS.THREE.Vector3(), near = [], sp = s.avatar(s.spect);
      for (const [id] of s.F) { if (id === s.me) continue; const av = s.avatar(id); if (!av || !av.tag || !av.tag.visible) continue; av.tag.getWorldPosition(v); if (Math.hypot(v.x - c2.position.x, v.z - c2.position.z) < 1.6) near.push(id); }
      return { moved: !!other, near, watchedTag: !!(sp && sp.tag && sp.tag.visible) }; });
    C.ok(!tags.near.length && !tags.watchedTag, `phone (watching): name tags by the camera or on the watched player: ${JSON.stringify(tags)}`);
    const t2 = await textProblems(q), bt2 = await btnProblems(q, '#sd-ui');
    C.ok(!t2.length, `phone (watching): text on text: ${JSON.stringify(t2.slice(0, 3))}`); C.ok(!bt2.length, `phone (watching): buttons: ${JSON.stringify(bt2.slice(0, 3))}`);
    C.ok(!q.errors.length, 'phone: page errors: ' + [...new Set(q.errors)].slice(0, 3).join(' | '));
  } catch (e) { C.ok(false, `phone: ${e.message.slice(0, 300)}`); }
  await q.context().close();
}

// ------------------------------------------------------------------ the match end (a phone held upright): the final scoreboard and the way on
async function ending(b, C) {
  const p = await soloGame(b, { place: 'garden' });
  try {
    await ev(p, `window.TO_END = ${TO_END}; window.END_SEEN = ${END_SEEN};`);
    const ph = await ev(p, () => TO_END()); C.ok(ph === 'over', `end: the match never ended: ${ph}`);
    await ev(p, () => T.step(0.5)); const a = await ev(p, () => END_SEEN());
    C.ok(a.end && a.endIn && a.rows === a.F, `end: no final scoreboard with everyone on it, inside the screen: ${JSON.stringify(a)}`);
    C.ok(a.again && a.leave && a.againIn && a.leaveIn && /MAIN MENU/.test(a.leaveTxt), `end: PLAY AGAIN and MAIN MENU aren't both there: ${JSON.stringify(a)}`);
    C.ok(!a.hud.length, `end: the live HUD (score bar, prompts, buttons) still showing: ${a.hud.join(', ')}`);
    await sleep(500); { const t = await textProblems(p, '#sd-end'), bt = await btnProblems(p, '#sd-end'); C.ok(!t.length, `end: the end screen's text: ${JSON.stringify(t.slice(0, 3))}`); C.ok(!bt.length, `end: the end screen's buttons: ${JSON.stringify(bt.slice(0, 3))}`); }
    // ...the game's own end comes along behind it (the receipt's buttons hidden: this screen has them); still all there
    await ev(p, () => T.step(4, 1 / 10)); const b2 = await ev(p, () => ({ ...END_SEEN(), rc: !!(RS.director.receipt && RS.director.receipt.visible) }));
    C.ok(b2.gameover && b2.end && !b2.over && !b2.rc && b2.again && b2.leave, `end: once the game's over properly the end screen went (or the receipt's on top of it): ${JSON.stringify(b2)}`);
    { const bt = await btnProblems(p, '#sd-end'); C.ok(!bt.length, `end: the end screen's buttons (game over): ${JSON.stringify(bt.slice(0, 3))}`); }
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/snd-end-phone.png' }).catch(() => {});
    // PLAY AGAIN: a new game of it
    const again = await ev(p, async () => { const old = T.s(); document.querySelector('#sd-end .again').click(); for (let i = 0; i < 60 && (!RS.director.snd || RS.director.snd === old); i++) { await new Promise(r => setTimeout(r, 100)); RS.sim(1 / 30); } const s = RS.director.snd; return { fresh: !!s && s !== old, phase: s && s.phase, over: document.body.classList.contains('sd-over'), gameover: document.body.classList.contains('gameover') }; });
    C.ok(again.fresh && again.phase !== 'over' && !again.over && !again.gameover, `end: PLAY AGAIN didn't start a new game: ${JSON.stringify(again)}`);
    // MAIN MENU: back to the title
    await ev(p, HELP); await ev(p, () => { const s = T.s(); s.startT = 0; for (let i = 0; i < 60 && s.phase !== 'buy'; i++) RS.sim(1 / 30); }); await ev(p, `window.TO_END = ${TO_END};`); await ev(p, () => { TO_END(); T.step(0.5); });
    await ev(p, () => document.querySelector('#sd-end .leave').click());      // (the title, on the same page since 2.31.261)
    const menu = await p.waitForFunction(() => !/mode=snd/.test(location.href) && document.querySelector('.playbtn'), null, { timeout: 120000 }).then(() => true, () => false);
    C.ok(menu, 'end: MAIN MENU didn\'t go back to the title');
    C.ok(!p.errors.length, 'end: page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } catch (e) { C.ok(false, `end: ${e.message.slice(0, 300)}`); }
  await p.context().close();
  // a computer, and the Quest (its own end: the pause menu's PLAY AGAIN / MAIN MENU in front of you)
  const q = await soloGame(b, { place: 'pub', width: 1280, height: 720, mobile: false });
  try { await ev(q, `window.TO_END = ${TO_END}; window.END_SEEN = ${END_SEEN};`); await ev(q, () => { TO_END(); T.step(0.5); }); const a = await ev(q, () => END_SEEN());
    C.ok(a.end && a.endIn && a.again && a.leave && !a.hud.length && a.rows === a.F, `end (pc): ${JSON.stringify(a)}`);
    const t = await textProblems(q, '#sd-end'), bt = await btnProblems(q, '#sd-end'); C.ok(!t.length && !bt.length, `end (pc): text ${JSON.stringify(t.slice(0, 2))} buttons ${JSON.stringify(bt.slice(0, 2))}`);
  } catch (e) { C.ok(false, `end (pc): ${e.message.slice(0, 300)}`); }
  await q.context().close();
}

// ------------------------------------------------------------------ a phone on its side
async function phoneSide(b, C) {
  const p = await soloGame(b, { place: 'shop', width: 844, height: 390 });
  try {
    await sleep(600); const t = await textProblems(p, '#sd-pick'), bt = await btnProblems(p, '#sd-pick');
    C.ok(!t.length, `phone on its side: the shop's text: ${JSON.stringify(t.slice(0, 3))}`); C.ok(!bt.length, `phone on its side: the shop's buttons: ${JSON.stringify(bt.slice(0, 3))}`);
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/snd-shop-side.png' });
    const nd = await everybodyDrawn(p); C.ok(!nd, `phone on its side: ${nd} bots never drawn`);
    await ev(p, () => { const s = T.s(); s.pickGun('cheese'); s.closePicker(); s.botsFrozen = true; s.H.ends = s.clock; T.step(0.5); }); await sleep(3500); await ev(p, () => { T.clearPops(); T.step(0.3); });
    const t2 = await textProblems(p), bt2 = await btnProblems(p, '#sd-ui');
    C.ok(!t2.length, `phone on its side: text on text: ${JSON.stringify(t2.slice(0, 3))}`); C.ok(!bt2.length, `phone on its side: buttons: ${JSON.stringify(bt2.slice(0, 3))}`);
    await ev(p, () => T.s().showBoard(true)); const t3 = await textProblems(p, '#sd-board'); C.ok(!t3.length, `phone on its side: the scoreboard's text: ${JSON.stringify(t3.slice(0, 3))}`); await ev(p, () => T.s().showBoard(false));
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/snd-hud-side.png' });
    C.ok(!p.errors.length, 'phone on its side: page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } catch (e) { C.ok(false, `phone on its side: ${e.message.slice(0, 300)}`); }
  await p.context().close();
}

// ------------------------------------------------------------------ a computer: keys and the mouse
async function pc(b, C) {
  const p = await soloGame(b, { place: 'pub', width: 1280, height: 720, mobile: false });
  try {
    await sleep(600); const t = await textProblems(p, '#sd-pick'), bt = await btnProblems(p, '#sd-pick');
    C.ok(!t.length, `pc: the shop's text: ${JSON.stringify(t.slice(0, 3))}`); C.ok(!bt.length, `pc: the shop's buttons: ${JSON.stringify(bt.slice(0, 3))}`);
    const dg = await ev(p, () => { const o = [...document.querySelectorAll('#sd-pick .card')].map(c => c.dataset.g); return o.indexOf('beans') + 1; });      // (its number in the shop's order)
    await p.keyboard.press('Digit' + dg); await ev(p, () => T.step(0.1));
    const k = await ev(p, () => ({ gun: T.s().my.gun, open: T.s().pickOpen }));
    C.ok(k.gun === 'beans' && k.open, `pc: ${dg} in the shop didn't take the bean shotgun: ${JSON.stringify(k)}`);
    await p.keyboard.press('KeyB'); await ev(p, () => { const s = T.s(); s.botsFrozen = true; s.H.ends = s.clock; T.step(0.3); T.rich(); s.loadGun('monstor'); s.my.drawEnd = 0; });
    // R reloads, F fires, a held mouse button fires, Q swaps, X flicks the fire mode, T inspects, TAB the scoreboard, the right button aims, E held plants
    await ev(p, () => { T.s().my.mag = 5; }); await p.keyboard.press('KeyR'); const r1 = await ev(p, () => !!T.s().my.reloadEnd); await ev(p, () => T.step(2.5));
    const m0 = await ev(p, () => T.s().my.mag); await p.keyboard.down('KeyF'); await ev(p, () => T.step(0.6)); await p.keyboard.up('KeyF'); const m1 = await ev(p, () => T.s().my.mag);
    const box = await ev(p, () => { const r = RS.renderer.domElement.getBoundingClientRect(); return [r.left + r.width * 0.3, r.top + r.height * 0.4]; });
    await p.mouse.move(box[0], box[1]); await p.mouse.down(); await ev(p, () => T.step(0.5)); await p.mouse.up(); const m2 = await ev(p, () => T.s().my.mag);
    C.ok(r1 && m0 === 30, `pc: R didn't reload (${r1}, ${m0})`); C.ok(m1 < m0 - 2, `pc: holding F didn't fire the automatic: ${m0} -> ${m1}`); C.ok(m2 < m1 - 2, `pc: holding the mouse button didn't fire: ${m1} -> ${m2}`);
    await p.keyboard.press('KeyQ'); await ev(p, () => T.step(0.6)); const q1 = await ev(p, () => T.s().my.gun); await p.keyboard.press('KeyQ'); await ev(p, () => T.step(0.8)); const q2 = await ev(p, () => T.s().my.gun);
    await p.keyboard.press('KeyX'); const md = await ev(p, () => T.s().fireMode());
    await p.keyboard.press('KeyT'); await ev(p, () => T.step(0.2)); const insp = await ev(p, () => !!T.s().my.insp);
    await p.keyboard.down('Tab'); const tab = await ev(p, () => document.getElementById('sd-board').classList.contains('on')); { const tt = await textProblems(p, '#sd-board'); C.ok(!tt.length, `pc: the scoreboard's text: ${JSON.stringify(tt.slice(0, 3))}`); } await p.keyboard.up('Tab'); const tabOff = await ev(p, () => !document.getElementById('sd-board').classList.contains('on'));
    await p.mouse.down({ button: 'right' }); await ev(p, () => T.step(0.4)); const ads = await ev(p, () => T.s().my.adsK); await p.mouse.up({ button: 'right' }); await ev(p, () => T.step(0.4)); const ads2 = await ev(p, () => T.s().my.adsK);
    C.ok(q1 !== 'monstor' && q2 === 'monstor', `pc: Q didn't swap to the sidearm and back: ${q1} ${q2}`); C.ok(md === 'burst', `pc: X didn't flick to burst: ${md}`); C.ok(insp, 'pc: T didn\'t inspect');
    C.ok(tab && tabOff, `pc: TAB (held) didn't show the scoreboard: ${tab} ${tabOff}`); C.ok(ads === 1 && ads2 === 0, `pc: the right mouse button (held) didn't aim: ${ads} ${ads2}`);
    await ev(p, () => { const s = T.s(), me = s.mine(); s.att = me.team; s.H.att = me.team; s.hostBomb({ st: 'carried', id: 'me' }); T.stand(s.M.B[0], s.M.B[1]); T.step(0.1); });
    await p.keyboard.down('KeyE'); await ev(p, () => T.step(3.6)); await p.keyboard.up('KeyE'); const st = await ev(p, () => T.s().bomb.st);
    C.ok(st === 'planted', `pc: holding E at the site didn't plant: ${st}`);
    await sleep(3500); await ev(p, () => { T.clearPops(); T.step(0.3); });
    const t2 = await textProblems(p), bt2 = await btnProblems(p, '#sd-ui');
    C.ok(!t2.length, `pc: text on text: ${JSON.stringify(t2.slice(0, 3))}`); C.ok(!bt2.length, `pc: buttons: ${JSON.stringify(bt2.slice(0, 3))}`);
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/snd-pc.png' });
    C.ok(!p.errors.length, 'pc: page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } catch (e) { C.ok(false, `pc: ${e.message.slice(0, 300)}`); }
  await p.context().close();
}

// ------------------------------------------------------------------ the screens, on a phone held upright and an iPad either way up (touch)
// An iPad gets the computer's layout: the shop, the round's start and end all inside the screen, PAUSE in view. Everywhere:
// one screen at a time (the scoreboard shuts the shop), the dark tint behind a screen, no pick-up rings or light columns,
// and the round's words up straight after its end, gone before the shop, NEXT ROUND counting down on the scoreboard all the way
async function ipad(b, C, width, height) {
  const tag = `${width}x${height}`, tab = width > 700, p = await soloGame(b, { place: 'pub', width, height, mobile: true }), dir = process.env.SHOTS;
  const IN = () => { const r = (sel) => { const e = document.querySelector(sel); if (!e || getComputedStyle(e).display === 'none') return null; const q = e.getBoundingClientRect(); return q.width ? [q.left, q.top, q.right, q.bottom].map(Math.round) : null; };
    const ok = (q) => !!q && q[0] >= 0 && q[1] >= 0 && q[2] <= innerWidth + 0.5 && q[3] <= innerHeight + 0.5;
    const wb = RS.opening.box();
    return { splash: wb && RS.opening.said, splashIn: !!wb && ok([wb.x0, wb.y0, wb.x1, wb.y1]) && ok(r('#sd-top')), rb: ok(r('#sd-pick .rb')), stg: ok(r('#sd-pick .stg')), inf: ok(r('#sd-pick .inf')), dk: ok(r('#sd-pick .dk')), infR: r('#sd-pick .inf'), pause: ok(r('#menu-btn')), tint: document.body.classList.contains('sd-menu') && getComputedStyle(document.getElementById('sd-tint')).display !== 'none', studio: document.body.classList.contains('sd-shop3d') }; };
  try {
    await ev(p, `window.IN = ${IN};`); await ev(p, () => { const s = T.s(); T.step(0.3); s.roundSplash(s.roundMsg); }); await sleep(900);      // (the round's start again: its own clock may have run out while the page loaded)
    const a = await ev(p, () => ({ ...IN(), open: T.s().pickOpen, rings: RS.scene.getObjectByName('sd pick rings') || RS.scene.getObjectByName('sd pick glow') ? 1 : 0, picks: T.s().pk.length }));
    C.ok(a.rings === 0 && a.picks > 0, `${tag}: the pick-ups still have floor rings or light columns: ${JSON.stringify(a)}`);
    C.ok(a.open && (a.tint || a.studio) && a.pause, `${tag}: the shop's not open over its own backdrop (or the tint) with PAUSE in view: ${JSON.stringify(a)}`);
    // (the shop's every part inside the screen; on an iPad its panels no wider than they need be)
    C.ok(a.rb && a.stg && a.inf && a.dk, `${tag}: the shop isn't all inside the screen: ${JSON.stringify(a)}`);
    if (tab) C.ok(a.infR && a.infR[2] - a.infR[0] <= 640, `${tag}: an iPad's shop panels are stretched right across: ${JSON.stringify(a.infR)}`);
    if (dir) await p.screenshot({ path: `${dir}/snd-ipad-${tag}-shop.png`, timeout: 120000 }).catch(() => {});
    // one screen at a time: the scoreboard shuts the shop
    const one = await ev(p, () => { const s = T.s(); s.showBoard(true); const r = { board: s.boardOn, shop: s.pickOpen, tint: document.body.classList.contains('sd-menu') }; T.step(0.1); r.tint = document.body.classList.contains('sd-menu'); s.showBoard(false); T.step(0.1); r.after = document.body.classList.contains('sd-menu'); return r; });
    C.ok(one.board && !one.shop && one.tint && !one.after, `${tag}: the scoreboard didn't shut the shop (or the tint didn't follow): ${JSON.stringify(one)}`);
    // the round's end: said within a few frames, in the middle, and shut again before the next round's shop; the scoreboard counts down to it every frame
    const re = await ev(p, () => { const s = T.s(); s.botsFrozen = true; s.H.ends = s.clock; T.step(0.5); s.hostEnd(s.att, 'wiped'); const out = { frames: 0, first: -1, last: -1, nx: 0, card: '' };
      for (let i = 0; i < 400 && s.phase === 'post'; i++) { RS.sim(1 / 30); if (s.phase !== 'post') break; out.frames++; if (RS.opening.on && /ROUND (WON|LOST)/.test(RS.opening.said)) { if (out.first < 0) out.first = i; out.last = i; }
        if (/NEXT ROUND/.test(document.querySelector('#sd-top .mid small').textContent) && /^0:0\d$/.test(document.querySelector('#sd-top .mid b').textContent)) out.nx++; }
      out.phase = s.phase; out.shop = s.pickOpen; out.endGone = !/ROUND (WON|LOST)/.test(RS.opening.on ? RS.opening.said : ''); return out; });
    C.ok(re.frames > 60 && re.first >= 0 && re.first < 4 && re.last < re.frames && re.nx >= re.frames - 2 && re.phase === 'buy' && re.shop && re.endGone, `${tag}: the round's words weren't up at once, or didn't make way for the shop, or there was no NEXT ROUND: ${JSON.stringify(re)}`);
    if (tab) { await ev(p, () => { const s = T.s(); s.closePicker(); s.H.ends = s.clock; T.step(0.5); s.hostEnd(s.att, 'wiped'); T.step(0.3); }); await sleep(500); const e = await ev(p, () => IN());
      C.ok(e.splashIn && e.pause, `${tag}: the round's end isn't all inside the screen: ${JSON.stringify(e)}`); const t = await textProblems(p, '#rs-words'); C.ok(!t.length, `${tag}: the round's end text: ${JSON.stringify(t.slice(0, 2))}`);
      if (dir) await p.screenshot({ path: `${dir}/snd-ipad-${tag}-end.png`, timeout: 120000 }).catch(() => {}); }
    C.ok(!p.errors.length, `${tag}: page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } catch (e) { C.ok(false, `${tag}: ${e.message.slice(0, 300)}`); }
  await p.context().close();
}

// ------------------------------------------------------------------ the Quest
async function quest(b, C) {
  const p = await newPage(b, { width: 700, height: 500, xr: true });
  try {
    await p.goto('http://game.local/index.html?go=1&place=garden&mode=snd');
    await p.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 180000 });
    await p.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 120000 }).catch(() => {});
    await ev(p, () => { RS.renderer.xr.setFramebufferScaleFactor(0.12); window.__f = 0; RS.onFrame.push(() => { window.__f++; }); document.getElementById('enter-vr').click(); });
    await p.waitForFunction(() => RS.renderer.xr.isPresenting && RS.director.snd, null, { timeout: 60000 });
    await ev(p, HELP); await ev(p, () => { T.s().startT = 0; });
    const r = await ev(p, async () => { const s = T.s(), out = {}, wait = (t) => new Promise(res => setTimeout(res, t)), frames = async (n) => { const f0 = window.__f; for (let i = 0; i < 400 && window.__f < f0 + n; i++) await wait(25); };
      RS.renderer.render = () => {}; for (let i = 0; i < 200 && s.phase !== 'buy'; i++) await frames(1);
      await frames(2); out.panel = !!(s.panel.open && s.panel.cur && s.panel.cur.sdPick); out.dom = document.getElementById('sd-pick').classList.contains('on');
      // the controller points at the bean shotgun's card (second on the top row) and pulls the trigger
      s.panel.input('move', 310, 150); s.panel.input('down', 310, 150); await frames(3); out.gun = s.my.gun; out.closed = !s.panel.open;
      s.botsFrozen = true; s.H.ends = s.clock; await frames(3); out.phase = s.phase;
      const c = window.xrd && window.xrd.controllers && window.xrd.controllers.right, lc = window.xrd && window.xrd.controllers && window.xrd.controllers.left; out.hasCtl = !!(c && c.updateButtonValue);
      out.vrGun = !!(s.vrGun && s.vrGun.parent && s.vrGun.visible); out.gunOnCtl = !!(s.vrGun && s.vrGun.parent && s.vrGun.parent.type !== 'Scene');
      s.loadGun('monstor'); s.my.drawEnd = 0; await frames(3); const m0 = s.my.mag;
      if (out.hasCtl) { c.updateButtonValue('trigger', 1); await frames(8); c.updateButtonValue('trigger', 0); await frames(2); }
      out.fired = m0 - s.my.mag;
      if (out.hasCtl) { c.updateButtonValue('a-button', 1); await frames(2); c.updateButtonValue('a-button', 0); await frames(2); }
      out.reloading = !!s.my.reloadEnd || s.my.mag === m0; s.my.rl = null; s.my.reloadEnd = 0;
      if (lc && lc.updateButtonValue) { lc.updateButtonValue('x-button', 1); await frames(2); lc.updateButtonValue('x-button', 0); await frames(3); out.swapped = s.my.gun; lc.updateButtonValue('x-button', 1); await frames(2); lc.updateButtonValue('x-button', 0); await frames(12); out.back = s.my.gun;
        // the left hand on the front of the gun, holding grip: aimed with both hands
        s.my.drawEnd = 0; await frames(2); const L = (RS.player.hands || []).find(h => h.handedness === 'left' && h.ctrl); if (L && s.vrGun) { s.vrGun.updateMatrixWorld(true); const fore = s.vrGun.localToWorld(s.vrGun.userData.model.fore.clone()), lp = L.ctrl.parent.worldToLocal(fore); lc.position.set(lp.x, lp.y, lp.z); lc.updateButtonValue('squeeze', 1); await frames(6); out.twoHand = !!s.twoHand; lc.updateButtonValue('squeeze', 0); await frames(3); out.oneHand = !s.twoHand; } }
      out.box = JSON.stringify(RS.hudExtras()); out.laser = s.laser.visible;
      // PICKING TEAMS in the headset: a dark room round your head, not the page's screen
      s.covering = true; await frames(2); out.cover = s.coverVR.visible && !document.querySelector('#sd-teams.on'); s.coverOff(); await frames(1); out.coverOff = !s.coverVR.visible;
      // out of the round: stood 2.3m from who you're watching, facing them; the right stick steps you round them
      { const Th = RS.THREE, P = RS.player, mate = T.mates()[0], foe = T.enemies()[0]; if (mate && foe && c && c.updateAxes) { s.botsFrozen = true; s.hostKill(s.me, foe.id, false); s.spect = mate.id; await frames(4);
          const at = () => { const q = s.posOf(mate.id, new Th.Vector3()), f = P.camera.getWorldDirection(new Th.Vector3()).setY(0).normalize(), to = q.clone().sub(P.head).setY(0); return { d: +to.length().toFixed(2), ang: +(f.angleTo(to.normalize()) * 57.3).toFixed(1), a: s.orbVR && +s.orbVR.a.toFixed(2) }; };
          const o1 = at(); c.updateAxes('thumbstick', 1, 0); await frames(3); c.updateAxes('thumbstick', 0, 0); await frames(3); const o2 = at(); out.orbit = { o1, o2 }; } }
      // the match's end in the headset: the pause menu's PLAY AGAIN / MAIN MENU in front of you
      for (let r = 0; r < 40 && s.phase !== 'over'; r++) { if (s.phase === 'buy') s.H.ends = s.clock; else if (s.phase === 'live') s.hostEnd(s.att, 'wiped'); else if (s.phase === 'post') s.H.nextAt = s.clock; await frames(2); }
      s.overAt = s.clock - 10; for (let i = 0; i < 60 && !document.body.classList.contains('gameover'); i++) await frames(1); await frames(3); out.vrEnd = document.getElementById('pause').classList.contains('show-end') && document.getElementById('end-leave').offsetParent !== null;
      return out; });
    C.ok(r.panel && !r.dom, `quest: the shop isn't on a panel in the headset: ${JSON.stringify(r)}`);
    C.ok(r.gun === 'beans' && r.closed, `quest: pointing at the shotgun and pulling the trigger didn't buy it: ${JSON.stringify(r)}`);
    C.ok(r.vrGun && r.gunOnCtl, `quest: no gun on the right controller: ${JSON.stringify(r)}`);
    if (r.hasCtl) { C.ok(r.fired >= 1, `quest: the trigger didn't fire: ${JSON.stringify(r)}`); C.ok(r.reloading, `quest: A didn't reload: ${JSON.stringify(r)}`);
      C.ok(r.swapped && r.swapped !== 'monstor' && r.back === 'monstor', `quest: X didn't swap guns: ${JSON.stringify(r)}`); C.ok(r.twoHand && r.oneHand, `quest: the left hand on the front (holding grip) didn't hold it with both hands: ${JSON.stringify(r)}`); }
    C.ok(/"box"/.test(r.box) && /\uE028/.test(r.box) && /\uE03F|\uE06A/.test(r.box), `quest: the wrist box hasn't got health and ammo: ${r.box}`);
    C.ok(r.cover && r.coverOff, `quest: PICKING TEAMS isn't round your head in the headset: ${JSON.stringify(r)}`);
    if (r.orbit) { const { o1, o2 } = r.orbit; C.ok(Math.abs(o1.d - 2.3) < 0.4 && Math.abs(o2.d - 2.3) < 0.4 && o1.ang < 12 && o2.ang < 12 && Math.abs(Math.abs(o2.a - o1.a) - 0.52) < 0.05, `quest: watching, you're not stood round them facing them, or the stick didn't step you round: ${JSON.stringify(r.orbit)}`); }
    C.ok(r.vrEnd, `quest: the match's end didn't put PLAY AGAIN / MAIN MENU in front of you: ${JSON.stringify(r)}`);
    console.log(`  quest: ${JSON.stringify({ ...r, box: undefined })}`);
    C.ok(!p.errors.length, 'quest: page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } catch (e) { C.ok(false, `quest: ${e.message.slice(0, 300)}`); }
  await p.context().close();
}

// ------------------------------------------------------------------ two real games in a room
async function mp(C) {
  const host = await startRoomHost(), b = await launch();
  try {
    const WHO = [['HOSTY', 'lewis'], ['GUESTY', 'chloe']], pages = [];
    for (const [name, ch] of WHO) { const p = await newPage(b, { width: 480, height: 360 }); p.pname = name; p.ch = ch; pages.push(p); await p.goto('http://game.local/index.html?relay=' + encodeURIComponent(host.url), { timeout: 240000 }); await p.waitForTimeout(1200); }
    const cl = (p, s) => ev(p, (s) => document.querySelector(s).click(), s);
    const join = async (p, code) => { await cl(p, '.playbtn'); await sleep(400); await cl(p, '#pick-multi'); await sleep(400);
      await ev(p, ([n, c]) => { localStorage.setItem('rs_uname', n); document.querySelector(`#char-grid .mate[data-id="${c}"]`).click(); }, [p.pname, p.ch]); await cl(p, '#char-next'); await sleep(400);
      if (!code) { await cl(p, '#mp-host2'); await p.waitForFunction(() => window.ronnieMP && ronnieMP.net && ronnieMP.net.code && ronnieMP.net.status === 'on', null, { timeout: 60000 }); return ev(p, () => ronnieMP.net.code); }
      await ev(p, (c) => { document.querySelector('#mp-code2').value = c; document.querySelector('#mp-join2').click(); }, code); await p.waitForFunction(() => window.ronnieMP && ronnieMP.net && ronnieMP.net.status === 'on', null, { timeout: 60000 }); };
    const [H, G] = pages, code = await join(H); await join(G, code);
    await cl(H, '#room-go'); await sleep(400); await ev(H, () => document.querySelector('.scene[data-id="garden"]').click()); await sleep(300);
    await ev(H, () => document.querySelector('.screen[data-s="place"] .bigbtn').click()); await sleep(500);
    await ev(H, () => { const f = () => document.querySelector('.flip[data-id="roam"]'); f() && f().click(); }); await sleep(300);
    await ev(H, () => document.querySelector('.screen[data-s="mode"] .bigbtn').click()); await sleep(500);
    await ev(G, () => { const m = window.ronnieMP; if (m && m.role === 'join' && !m.ready) document.querySelector('#room-ready').click(); }); await sleep(1500); await cl(H, '#go');
    for (const p of pages) await p.waitForFunction(() => { const st = document.getElementById('start'), inGame = window.RS && document.body.classList.contains('ready') && st && st.classList.contains('gone');
      if (inGame) { const bt = document.querySelector('#play-flat'); if (bt && bt.offsetParent) bt.click(); } return inGame && !RS.player.menuLock; }, null, { timeout: 300000, polling: 700 });
    await ev(H, () => RS.newGame('snd'));
    for (const p of pages) await p.waitForFunction(() => { return window.RS && RS.director.snd; }, null, { timeout: 240000, polling: 700 });
    for (const p of pages) { await ev(p, HELP); await ev(p, () => { RS.renderer.__render = RS.renderer.render; RS.renderer.render = () => {}; }); }
    await ev(H, () => { T.s().startT = 0; });
    for (const p of pages) await p.waitForFunction(() => T.s().phase === 'buy', null, { timeout: 90000 }).catch(() => C.ok(false, `mp: ${p.pname} never got to the shop`));
    await sleep(1500);
    // ---- the same full teams on both
    const team = (p) => ev(p, () => [...T.s().F.values()].map(f => f.id + ':' + f.team).sort().join(','));
    const tH = await team(H), tG = await team(G); C.ok(tH && tH === tG, `mp: the teams differ: ${tH} / ${tG}`);
    const ids = await ev(H, () => ({ me: T.s().me, guest: [...RS.net.players.keys()][0], teams: Object.fromEntries([...T.s().F.values()].map(f => [f.id, f.team])), att: T.s().att, n: T.s().F.size, bots: [...T.s().F.values()].filter(f => f.bot).length }));
    C.ok(ids.teams[ids.me] !== ids.teams[ids.guest], `mp: the two players are on the same side (humans should be split): ${JSON.stringify(ids.teams)}`);
    C.ok(ids.n === 8 && ids.bots === 6, `mp: two people in Lewis's garden aren't filled up to 4 a side with bots: ${JSON.stringify(ids)}`);
    // ---- the guest's buy reaches the host (and comes back with their money)
    // (first the line drops and comes back mid-shop: the guest asks the host for the round again; the shop stays up and still buys)
    await ev(G, () => { const s = T.s(); s._back = 0; const ap = s.apply.bind(s); s.apply = (k, m) => { if (k === 'sdState') s._back++; return ap(k, m); }; RS.net.send({ t: 'sdHello' }); });
    C.ok(await G.waitForFunction(() => T.s()._back > 0, null, { timeout: 30000 }).then(() => true, () => false), 'mp: the guest\'s catch-up (sdHello) never came back mid-shop');
    const gp = await ev(G, () => { const o = document.getElementById('sd-pick').classList.contains('on') && T.s().pickOpen; document.querySelector('#sd-pick .card[data-g="cheese"]').click(); document.querySelector('#sd-pick .acts .eq').click(); return o; });      // (a card shows its gun: EQUIP takes it)
    C.ok(gp, 'mp: the guest has no shop');
    const hg = await H.waitForFunction((id) => T.s().F.get(id).load.P === 'cheese' && T.s().F.get(id).gun === 'cheese', ids.guest, { timeout: 30000 }).then(() => true, () => false); C.ok(hg, 'mp: the host never heard the guest bought the cheese SMG');
    const gc = await G.waitForFunction(() => T.s().my.gun === 'cheese', null, { timeout: 30000 }).then(() => true, () => false); C.ok(gc, 'mp: the guest never got the cheese SMG (and £800 back)');
    // ---- live; a bot of the other side stood in front of the guest, held still
    await ev(H, () => { const s = T.s(); s.botsFrozen = true; s.H.ends = s.clock; });
    for (const p of pages) await p.waitForFunction(() => T.s().phase === 'live', null, { timeout: 60000 }).catch(() => C.ok(false, `mp: ${p.pname} never went live`));
    // (the round's clock held off: on a busy test machine the steps below outlast the round's 115s, and it used to end on
    // time halfway through, the plant and defuse then tried in the next round)
    await ev(H, () => { const s = T.s(); if (s.phase === 'live') s.H.ends = s.clock + 1800; });
    await ev(G, () => { const s = T.s(); s.closePicker(); });
    const target = await ev(H, (gid) => { const s = T.s(), gt = s.F.get(gid).team, e = [...s.F.values()].find(f => f.bot && f.team !== gt && f.alive), q = s.posOf(gid, new RS.THREE.Vector3()), nav = RS.room.nav;
      let c = null; for (let a = 0; a < 6.3 && !c; a += 0.3) { const k = nav.nearestFree(q.x + Math.cos(a) * 3.5, q.z + Math.sin(a) * 3.5), cc = nav.center(k); if (Math.hypot(cc.x - q.x, cc.y - q.z) > 2 && s.canSee(new RS.THREE.Vector3(q.x, 1.5, q.z), new RS.THREE.Vector3(cc.x, s.floor(cc.x, cc.y) + 1.1, cc.y))) c = cc; }
      if (!c) c = nav.center(nav.nearestFree(q.x + 3, q.z)); const b = s.bots.get(e.id); b.x = c.x; b.z = c.y; for (const [id, ob] of s.bots) if (id !== e.id && Math.abs(ob.x) < 100) ob.x += 200;      /* (the other bots out of the way: a shot stops at whoever's first in line) */ return { id: e.id, x: c.x, z: c.y }; }, ids.guest);
    await G.waitForFunction((t) => { const bp = T.s().botPose.get(t.id); return bp && Math.hypot(bp.x - t.x, bp.z - t.z) < 0.3; }, target, { timeout: 30000 }).catch(() => C.ok(false, 'mp: the bot\'s move never reached the guest'));
    await ev(H, () => { const s = T.s(); s._shots = 0; const rs = s.remoteShot.bind(s); s.remoteShot = (id, m) => { if (id !== s.me && !s.F.get(id).bot) s._shots++; rs(id, m); }; });
    const hit = await until(G, (t) => { const s = T.s(); if (T.s().F.get(t.id).hp < 150) return true; for (let i = 0; i < 3; i++) { const h = s.headOf(t.id, new RS.THREE.Vector3()); T.aim(h.x, h.y - 0.5, h.z); s.my.nextShot = 0; s.my.drawEnd = 0; s.fire(); } return false; }, target, { timeout: 30000, every: 800 });
    const hitH = await H.waitForFunction((id) => T.s().F.get(id).hp < 150, target.id, { timeout: 30000 }).then(() => true, () => false);
    const hpH = await ev(H, (id) => T.s().F.get(id).hp, target.id); await sleep(1500); const hpG = await ev(G, (id) => T.s().F.get(id).hp, target.id);
    const gtr = hit && hitH ? '' : await ev(G, (t) => { const s = T.s(), h = s.headOf(t.id, new RS.THREE.Vector3()), P = RS.player.head, d = new RS.THREE.Vector3(h.x - P.x, h.y - 0.5 - P.y, h.z - P.z), L = d.length(); d.normalize(); const tr = s.trace(P.clone(), d, L + 2, s.curG()); return JSON.stringify({ L: +L.toFixed(1), hit: tr.hit && (tr.hit.id || 'mate'), gun: s.my.gun, alive: s.mine().alive, ph: s.phase, see: s.canSee(P.clone(), h) }); }, target);
    const htr = hit && hitH ? '' : await ev(H, ([gid, bid]) => { const s = T.s(), Th = RS.THREE, a = s.headOf(gid, new Th.Vector3()), b = s.posOf(bid, new Th.Vector3()), L = s.load(gid); return JSON.stringify({ a: a && a.toArray().map(v => +v.toFixed(2)), b: b && b.toArray().map(v => +v.toFixed(2)), see: a && b && s.canSee(a, b.clone().add({ x: 0, y: 1.1, z: 0 })), load: L, ph: s.phase, gAlive: s.F.get(gid).alive, teams: [s.F.get(gid).team, s.F.get(bid).team] }); }, [ids.guest, target.id]);
    C.ok(hit && hitH && hpH === hpG, `mp: the guest's shots on the bot: host sees ${hpH}, guest sees ${hpG} ${gtr} host: ${htr}`);
    C.ok((await ev(H, () => T.s()._shots)) >= 1, 'mp: the host never saw the guest\'s shots: ' + await ev(G, () => { const s = T.s(); return JSON.stringify({ alive: s.mine().alive, ph: s.phase, mag: s.my.mag, sprint: RS.player.sprint, pick: s.pickOpen }); }));
    // ---- a guest's rocket (sndblast.js): their own game says where it went off (sdBlast), the host checks it's one they
    // fired and works out who it got: an enemy stood by it is dead on both games, and both saw it go off
    const e2 = await ev(H, ([gid, t]) => { const s = T.s(), Th = RS.THREE, gt = s.F.get(gid).team, e = [...s.F.values()].find(f => f.bot && f.team !== gt && f.alive && f.id !== t.id), q = s.posOf(gid, new Th.Vector3()), nav = RS.room.nav; if (!e) return null;
      const hp = s.posOf(s.me, new Th.Vector3()); let c = null, best = -1;      // (in sight of the guest, 4m off; as far from the host as can be, so it's only the bot it gets)
      for (let a = 0; a < 6.3; a += 0.2) { const k = nav.nearestFree(q.x + Math.cos(a) * 4, q.z + Math.sin(a) * 4); if (k < 0) continue; const cc = nav.center(k), fh = hp ? Math.hypot(cc.x - hp.x, cc.y - hp.z) : 99;
        if (Math.hypot(cc.x - q.x, cc.y - q.z) > 2.6 && fh > best && s.canSee(new Th.Vector3(q.x, 1.5, q.z), new Th.Vector3(cc.x, s.floor(cc.x, cc.y) + 1.1, cc.y)) && s.canSee(new Th.Vector3(q.x, s.floor(q.x, q.z) + 0.4, q.z), new Th.Vector3(cc.x, s.floor(cc.x, cc.y) + 0.4, cc.y))) { c = cc; best = fh; } }
      if (!c) return null; const b = s.bots.get(e.id); b.x = c.x; b.z = c.y; const tb = s.bots.get(t.id); if (tb && Math.abs(tb.x) < 100) tb.x += 200;      /* (the first one out of the way) */ s.load(gid).P = 'rpg'; const bf = s.blastFx.bind(s); s._bl = 0; s.blastFx = (...x) => { s._bl++; return bf(...x); }; return { id: e.id, x: c.x, z: c.y }; }, [ids.guest, target]);
    if (e2) {
      await G.waitForFunction((t) => { const bp = T.s().botPose.get(t.id); return bp && Math.hypot(bp.x - t.x, bp.z - t.z) < 0.3; }, e2, { timeout: 30000 }).catch(() => {});
      await ev(G, (t) => { const s = T.s(), bf = s.blastFx.bind(s); s._bl = 0; s.blastFx = (...x) => { s._bl++; return bf(...x); }; s.loadGun('rpg'); s.my.drawEnd = 0; s.my.nextShot = 0; const h = s.headOf(t.id, new RS.THREE.Vector3()); T.aim(h.x, h.y - 0.6, h.z); s.fire(); }, e2);
      const deadH = await H.waitForFunction((id) => !T.s().F.get(id).alive, e2.id, { timeout: 20000 }).then(() => true, () => false);
      const deadG = await G.waitForFunction((id) => !T.s().F.get(id).alive, e2.id, { timeout: 20000 }).then(() => true, () => false);
      for (const p of [H, G]) await p.waitForFunction(() => T.s()._bl >= 1, null, { timeout: 8000 }).catch(() => {});      // (the word that it hit can get to the host before the host's own copy of the rocket lands)
      const bl = { H: await ev(H, () => T.s()._bl), G: await ev(G, () => T.s()._bl), tgt: await ev(H, (id) => Math.ceil(T.s().F.get(id).hp), target.id) };
      C.ok(deadH && deadG && bl.H >= 1 && bl.G >= 1, `mp: a guest's rocket at an enemy stood by it (dead on the host ${deadH}, on the guest ${deadG}; went off on the host's game ${bl.H}x, the guest's ${bl.G}x)`);
    } else C.ok(false, 'mp: no clear spot for the guest\'s rocket check');
    // ---- coming back mid-match: the host's state (everyone, their health, their kills) reaches the guest whole (sdState: its
    // fighters field mustn't be called "f", the relay's own sender field)
    const st0 = await ev(H, (id) => { const s = T.s(); return { n: s.F.size, hp: Math.ceil(s.F.get(id).hp) }; }, target.id);
    await ev(G, (id) => { const s = T.s(); s.F.get(id).hp = 1; s._gotState = 0; const ap = s.apply.bind(s); s.apply = (k, m) => { if (k === 'sdState') s._gotState = Object.keys(m.fs || {}).length; return ap(k, m); }; RS.net.send({ t: 'sdHello' }); }, target.id);
    const gs = await G.waitForFunction((n) => T.s()._gotState === n, st0.n, { timeout: 30000 }).then(() => true, () => false);
    const hpBack = await ev(G, (id) => Math.ceil(T.s().F.get(id).hp), target.id);
    C.ok(gs && hpBack === st0.hp, `mp: a guest coming back mid-match didn't get everyone from the host's state (${gs}, the bot's health ${hpBack} not ${st0.hp})`);
    // ---- the host's referee hurts the guest: the guest's own health and its red flash
    // (not till the guest's own screen is drawing the round: bots can't hurt anybody before that, `blind` in js/snd.js, and a slow machine takes its time. Without the hurt, the health kit after this isn't theirs to take either)
    C.ok(await H.waitForFunction((id) => !T.s().blind(id), ids.guest, { timeout: 60000 }).then(() => true, () => false), 'mp: the host still thinks the guest can\'t see the game, a minute on');
    await ev(H, ([gid, bid]) => { T.s().hostDamage(gid, bid, 25, false, new RS.THREE.Vector3(0, 1.5, 0)); }, [ids.guest, target.id]);
    const gh = await G.waitForFunction(() => T.s().mine().hp === 125, null, { timeout: 30000 }).then(() => true, () => false); C.ok(gh, 'mp: the guest\'s health didn\'t drop to 125 (150 - 25): ' + await ev(G, () => T.s().mine().hp));
    // ---- the guest walks onto a pick-up: the host gives it them (stood on it till the host's heard where they are)
    const pki = await ev(G, () => { const s = T.s(), i = s.pk.findIndex(q => q.on && q.k === 'burger'); const j = i >= 0 ? i : s.pk.findIndex(q => q.on); return { i: j, k: s.pk[j].k }; });      // (a health kit: they're hurt)
    const took = await until(G, (i) => { const s = T.s(), q = s.pk[i]; if (!q.on) return true; if (q.k === 'ammo') s.my.reserve = 0; T.stand(q.x, q.z); return false; }, pki.i, { timeout: 40000, every: 700 });
    const tookH = await H.waitForFunction((i) => !T.s().pk[i].on, pki.i, { timeout: 30000 }).then(() => true, () => false);
    C.ok(took && tookH, `mp: the guest's pick-up (${pki.k}) wasn't taken on both games (host ${tookH}, guest ${!!took})`);
    // ---- a gun on the floor by the guest: they take it (the host gives it them)
    const dropAt = await ev(G, () => { const h = RS.player.head; return [h.x, h.z]; });
    await ev(H, (at) => T.s().hostDrop('baguette', at[0] + 0.3, at[1]), dropAt);
    const grabbed = await until(G, (at) => { const s = T.s(); if (s.my.slots.P && s.my.slots.P.g === 'baguette') return true; T.stand(at[0] + 0.3, at[1]); s.grabT = 0; s.startAct(); s.endAct(); return false; }, dropAt, { timeout: 40000, every: 700 });
    const grabH = await H.waitForFunction((id) => T.s().F.get(id).load.P === 'baguette', ids.guest, { timeout: 30000 }).then(() => true, () => false);
    const gi = grabbed && grabH ? '' : await ev(H, (gid) => { const s = T.s(); return JSON.stringify({ ph: s.phase, alive: s.F.get(gid).alive, drops: [...s.H.drops.values()].map(d => d.g), load: s.load(gid) }); }, ids.guest);
    C.ok(grabbed && grabH, `mp: the guest taking the baguette off the floor (guest ${!!grabbed}, host ${grabH}) ${gi}`);
    // ---- a bot defusing (the host runs it): lying at the bomb with a laptop on the guest's game too, then back up
    const botId = await ev(H, () => { const s = T.s(), f = [...s.F.values()].find(f => f.bot && f.alive && f.team !== s.att), b = f && s.bots.get(f.id); if (!b) return null;
      s.botsFrozen = true; s.hostBomb({ st: 'planted', id: f.id, p: [s.M.B[0], s.M.B[1]], s: 'B', left: 40 }); b.x = s.M.B[0] - 1.2; b.z = s.M.B[1]; f.acting = 'defuse'; s.net.send({ t: 'sdAct', k: 'defuse', on: 1, id: f.id }); return f.id; });
    if (botId) { const seen = await G.waitForFunction((id) => { const s = T.s(), av = s.avatar(id), r = av && av.c && av.c.rag; if (!av || !av.prone || !(av.proneK > 0.8) || !r || !s.bomb.p) return false; return r.parts.pelvis.body.position.y - s.floor(s.bomb.p[0], s.bomb.p[1]) < 0.35 && s.laptops.some(l => l.visible); }, botId, { timeout: 15000, polling: 100 }).then(() => true, () => false);
      C.ok(seen, `mp: the guest didn't see a bot lying at the bomb with a laptop while it defused`);
      await ev(H, (id) => { const s = T.s(); s.F.get(id).acting = null; s.net.send({ t: 'sdAct', k: '', on: 0, id }); }, botId);      // (still held: let go at a planted bomb, it'd defuse again)
      const up = await G.waitForFunction((id) => { const av = T.s().avatar(id); return av && !av.prone && !(av.proneK > 0); }, botId, { timeout: 10000 }).then(() => true, () => false);
      C.ok(up, `mp: the bot didn't get back up on the guest's game when it stopped defusing`);
      }      // (the bots stay held: let loose, they shot the attacker on its way to plant, or ended the round)
    else C.ok(false, 'mp: no defending bot to defuse');
    // ---- the attacker plants, the defender defuses, both games see it
    const attP = ids.teams[ids.me] === ids.att ? H : G, defP = attP === H ? G : H, attId = attP === H ? ids.me : ids.guest;
    await ev(H, (id) => T.s().hostBomb({ st: 'carried', id }), attId);
    await attP.waitForFunction(() => T.s().bomb.st === 'carried' && T.s().bomb.id === T.s().me, null, { timeout: 30000 }).catch(() => C.ok(false, 'mp: the attacker never got the bomb'));
    await ev(attP, () => { const s = T.s(); T.stand(s.M.A[0], s.M.A[1]); });
    await sleep(1200); await ev(attP, () => { T.s().actHeld = true; T.s().startAct(); });
    const planted = await defP.waitForFunction(() => T.s().bomb.st === 'planted', null, { timeout: 60000 }).then(() => true, () => false);
    C.ok(planted, `mp: ${attP.pname} held PLANT at A but ${defP.pname} never saw it planted: ` + (planted ? '' : await ev(attP, () => { const s = T.s(), me = s.mine(), h = RS.player.head; return JSON.stringify({ ph: s.phase, alive: me.alive, hp: me.hp, bomb: s.bomb, act: s.my.act, held: s.actHeld, what: s.actWhat(), at: [+h.x.toFixed(1), +h.z.toFixed(1)], A: s.M.A, team: me.team, att: s.att, host: s.host, net: RS.net.status }); })) + ' guest ' + (planted ? '' : await ev(defP, () => { const s = T.s(); return JSON.stringify({ ph: s.phase, bomb: s.bomb, net: RS.net.status, r: s.round }); })));
    if (planted) { await ev(defP, () => { const s = T.s(); T.stand(s.bomb.p[0], s.bomb.p[1]); }); await sleep(1200); await ev(defP, () => { const s = T.s(); s.actHeld = true; s.startAct(); if (s.my.act) s.my.act.T = 120; });      // (held at the laptop till the other game's seen it: let go below)
      // the defuser lies on the floor at the bomb, typing on a laptop: seen on the other game too
      const defId = attP === H ? ids.guest : ids.me;
      const prone = await attP.waitForFunction((id) => { const s = T.s(), av = s.avatar(id), r = av && av.c && av.c.rag; if (!av || !av.prone || !(av.proneK > 0.8) || !r) return false; const y = r.parts.pelvis.body.position.y - s.floor(s.bomb.p[0], s.bomb.p[1]); return y < 0.35 && s.laptops.some(l => l.visible && Math.hypot(l.position.x - s.bomb.p[0], l.position.z - s.bomb.p[1]) < 1.2); }, defId, { timeout: 30000, polling: 100 }).then(() => true, () => false);
      C.ok(prone, `mp: ${attP.pname} didn't see ${defP.pname} lying at the bomb with a laptop while defusing`);
      await ev(defP, () => { const a = T.s().my.act; if (a) a.T = 0; });
      const defused = await attP.waitForFunction(() => T.s().phase === 'post' && T.s().lastEnd && T.s().lastEnd.why === 'defused', null, { timeout: 60000 }).then(() => true, () => false);
      const sc = []; for (const p of pages) sc.push(await ev(p, () => JSON.stringify(T.s().sc)));
      C.ok(defused && sc[0] === sc[1], `mp: the defuse didn't end the round the same on both: ${defused} ${sc.join(' / ')}`); }
    // ---- round 2: the shop on both; the bots drawn on the guest
    await ev(H, () => { T.s().H.nextAt = T.s().clock; });
    for (const p of pages) await p.waitForFunction(() => T.s().round === 2 && T.s().phase === 'buy', null, { timeout: 60000 }).catch(async () => C.ok(false, `mp: ${p.pname} never got to round 2: ` + await ev(p, () => { const s = T.s(); return JSON.stringify({ r: s.round, ph: s.phase, host: !!s.host, next: s.H && +(s.H.nextAt - s.clock).toFixed(1), ends: +((s.endsAt || 0) - s.clock).toFixed(1) }); })));
    for (const p of pages) C.ok(await ev(p, () => document.getElementById('sd-pick').classList.contains('on') || !RS.player.flatMode), `mp: ${p.pname} has no shop in round 2`);
    const pup = await ev(G, () => { const s = T.s(); return { bots: [...s.F.values()].filter(f => f.bot).length, puppets: s.puppets.size }; });
    C.ok(pup.bots >= 6 && pup.puppets === pup.bots, `mp: the guest doesn't draw the bots: ${JSON.stringify(pup)}`);
    // ---- to the end: both have the result, the guest its own receipt
    await ev(H, async () => { const s = T.s(); for (let r = 0; r < 30 && s.phase !== 'over'; r++) { if (s.phase === 'buy') s.H.ends = s.clock; else if (s.phase === 'live') s.hostEnd(s.att, 'wiped'); else if (s.phase === 'post') s.H.nextAt = s.clock; RS.sim(1 / 30); await new Promise(r => setTimeout(r, 300)); } });
    for (const p of pages) await p.waitForFunction(() => T.s().phase === 'over', null, { timeout: 60000 }).catch(() => C.ok(false, `mp: ${p.pname} never got the result`));
    // ---- the end screen on both: the final scoreboard; the host can PLAY AGAIN (everyone), the guest only go back to the lobby
    for (const p of pages) { await ev(p, `window.END_SEEN = ${END_SEEN};`); await sleep(600); const a = await ev(p, () => END_SEEN()), host = p === H;
      C.ok(a.end && a.endIn && a.rows === a.F && !a.hud.length, `mp: ${p.pname}'s end screen: ${JSON.stringify(a)}`);
      C.ok(a.leave && /LOBBY/.test(a.leaveTxt) && (host ? a.again : !a.again), `mp: ${p.pname}'s end buttons (the host PLAY AGAIN, both RETURN TO LOBBY): ${JSON.stringify(a)}`);
      const bt = await btnProblems(p, '#sd-end'); C.ok(!bt.length, `mp: ${p.pname}'s end screen buttons: ${JSON.stringify(bt.slice(0, 2))}`); }
    await ev(H, () => { T.s().overAt = T.s().clock - 10; });
    const rec = await G.waitForFunction(() => document.body.classList.contains('gameover'), null, { timeout: 60000 }).then(() => true, () => false);
    const gl = await ev(G, () => T.s().summary().map(l => l.join(' ')).join(' | '));
    C.ok(rec && /SEARCH & DESTROY/.test(gl) && /YOUR TEAM/.test(gl), `mp: the guest has no receipt of their own: ${rec} ${gl.slice(0, 200)}`);
    // ---- the host's PLAY AGAIN: everyone's READY card (the board steps aside for it); the guest's RETURN TO LOBBY
    await sleep(800); await ev(H, () => document.querySelector('#sd-end .again').click());
    const rcH = await H.waitForFunction(() => { const r = document.getElementById('rc-card'); return r && r.offsetHeight > 0 && getComputedStyle(document.getElementById('sd-end')).display === 'none'; }, null, { timeout: 30000 }).then(() => true, () => false);
    const rcG = await G.waitForFunction(() => { const r = document.getElementById('rc-card'); return r && r.offsetHeight > 0; }, null, { timeout: 30000 }).then(() => true, () => false);
    C.ok(rcH && rcG, `mp: the host's PLAY AGAIN didn't bring up the READY card for both (host ${rcH}, guest ${rcG})`);
    await ev(G, () => { const b = document.querySelector('#sd-end .leave'); if (b) b.click(); else document.getElementById('over-leave').click(); });
    const toLobby = await G.waitForFunction(() => { const s = document.querySelector('#start .screen.on'); return s && s.dataset.s === 'room' && !window.RS && ronnieMP.net && ronnieMP.net.status === 'on'; }, null, { timeout: 60000 }).then(() => true, () => false);      // (the lobby on the same page, still in the room: 2.31.261)
    C.ok(toLobby, 'mp: the guest\'s RETURN TO LOBBY didn\'t go back to the room\'s lobby');
    for (const p of pages) C.ok(!p.errors.length, `mp: ${p.pname}: page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | '));
    for (const p of pages) { const cr = p.crashes.filter(c => !['start', 'hang'].includes(c.k)); C.ok(!cr.length, `mp: ${p.pname}: crash reports: ` + cr.slice(0, 2).map(c => JSON.stringify(c).slice(0, 200)).join(' | ')); }
    console.log(`  mp: teams ${tH}; guest's hit left the bot on ${hpH}; ${pki.k} picked up; final ${await ev(H, () => JSON.stringify(T.s().sc))}`);
  } catch (e) { C.ok(false, `mp: ${e.message.slice(0, 400)}`); }
  finally { await b.close(); await host.close(); }
}

// ------------------------------------------------------------------ the developer test room's fake players
async function fakes(C) {
  const host = await startRoomHost(), b = await launch(), N = +(process.env.FAKES || 3);
  try {
    const p = await newPage(b, { width: 640, height: 400 });
    await p.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {} });
    await p.goto(`http://game.local/index.html?devmp=${N}&relay=${encodeURIComponent(host.url)}`, { timeout: 240000 });
    await p.waitForFunction((n) => { const m = window.ronnieMP; return m && m.net && m.net.status === 'on' && m.net.players.size === n && [...m.net.players.values()].every(q => q.ready && q.char); }, N, { timeout: 90000, polling: 500 });
    await ev(p, () => document.getElementById('room-go').click()); await sleep(400);
    await ev(p, () => { document.querySelector('.scene[data-id="garden"]').click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }); await sleep(500);
    await ev(p, () => { const f = document.querySelector('.flip[data-id="roam"]'); f && f.click(); document.querySelector('.screen[data-s="mode"] .bigbtn').click(); }); await sleep(500);
    await ev(p, () => document.getElementById('go').click());
    await p.waitForFunction(() => { const st = document.getElementById('start'), inGame = window.RS && document.body.classList.contains('ready') && st && st.classList.contains('gone');
      if (inGame) { const bt = document.querySelector('#play-flat'); if (bt && bt.offsetParent) bt.click(); } return inGame && !RS.player.menuLock; }, null, { timeout: 240000, polling: 700 });
    await ev(p, () => { RS.renderer.__render = RS.renderer.render; RS.renderer.render = () => {}; });
    await ev(p, () => RS.newGame('snd')); await p.waitForFunction(() => RS.director.snd, null, { timeout: 60000 }); await ev(p, HELP);
    await ev(p, () => { T.s().startT = 0; }); await p.waitForFunction(() => T.s().phase === 'buy', null, { timeout: 60000 });
    // the seats: everyone in the room has one, bots fill the rest (Lewis's garden: four a side)
    const seats = await ev(p, () => { const s = T.s(), F = [...s.F.values()]; return { R: F.filter(f => f.team === 'R').length, B: F.filter(f => f.team === 'B').length, bots: F.filter(f => f.bot).length, people: F.filter(f => !f.bot).length }; });
    C.ok(seats.R === 4 && seats.B === 4 && seats.people === N + 1 && seats.bots === 8 - N - 1, `fakes: ${N} fake players and me aren't topped up to four a side with bots: ${JSON.stringify(seats)}`);
    // they shop
    const guns = await p.waitForFunction(() => { const s = T.s(); return [...RS.net.players.keys()].every(id => s.F.get(id) && s.F.get(id).picked) && [...RS.net.players.keys()].map(id => s.F.get(id).gun); }, null, { timeout: 30000 }).then(h => h.jsonValue(), () => null);
    const bought = await ev(p, () => [...RS.net.players.keys()].filter(id => T.s().F.get(id).load.P).length);
    // one of them carries the bomb (if they attack), then they're let loose: they walk, shoot, plant
    const plan = await ev(p, () => { const s = T.s(), fk = [...RS.net.players.keys()], att = fk.filter(id => s.F.get(id).team === s.att); s.closePicker(); s.mine().alive = false;
      const car = att[0] || null; if (car) { s.hostBomb({ st: 'carried', id: car }); const hd = s.hostDamage.bind(s); s.hostDamage = (v, ...a) => { if (v !== car) hd(v, ...a); }; }      /* (the carrier can't be shot down: this is about the plant. Not with hp 1e6: the host's own sdDmg puts it back to SD.HP at the first hit, and the fakes on the other side then shot it dead as it planted) */ s._fs = 0; const rs = s.remoteShot.bind(s); s.remoteShot = (id, m) => { if (fk.includes(id)) s._fs++; rs(id, m); };
      s.H.ends = s.clock; s.botsFrozen = true; s._p0 = Object.fromEntries(fk.map(id => { const q = s.posOf(id, new RS.THREE.Vector3()); return [id, q ? [q.x, q.z] : null]; })); return { car, fk }; });
    // (each fake gets an enemy bot stood where it can see it, again every few seconds till it's shot at: a busy machine runs them slowly)
    const placeBots = () => ev(p, () => { const s = T.s(), nav = RS.room.nav, Th = RS.THREE, used = new Set(); for (const id of [...RS.net.players.keys()]) { const q = s.posOf(id, new Th.Vector3()), f = s.F.get(id); if (!q || !f) continue; const e = [...s.F.values()].find(o => o.bot && o.team !== f.team && o.alive && !used.has(o.id)); if (!e) continue; used.add(e.id);
      for (let a = 0; a < 6.3; a += 0.4) { const k = nav.nearestFree(q.x + Math.cos(a) * 4, q.z + Math.sin(a) * 4), c = nav.center(k); if (s.canSee(new Th.Vector3(q.x, 1.5, q.z), new Th.Vector3(c.x, 1.4, c.y))) { const b = s.bots.get(e.id); b.x = c.x; b.z = c.y; break; } } } });
    const moved = await until(p, () => { const s = T.s(); return Object.entries(s._p0).filter(([id, a]) => { const q = s.posOf(id, new RS.THREE.Vector3()); return a && q && Math.hypot(q.x - a[0], q.z - a[1]) > 1.5; }).length >= 2; }, null, { timeout: 60000, every: 1000 });
    let shot = false; for (let i = 0; i < 15 && !shot; i++) { await placeBots(); await sleep(4000); shot = await ev(p, () => T.s()._fs >= 1); }
    const r = await ev(p, () => { const s = T.s(); const moved = Object.entries(s._p0).filter(([id, a]) => { const q = s.posOf(id, new RS.THREE.Vector3()); return a && q && Math.hypot(q.x - a[0], q.z - a[1]) > 1.5; }).length; return { moved, shots: s._fs, bomb: s.bomb.st, phase: s.phase }; });
    C.ok(Array.isArray(guns) && bought >= 1, `fakes: the fake players never shopped: ${JSON.stringify({ guns, bought })}`);
    C.ok(moved, `fakes: the fake players didn't go anywhere: ${JSON.stringify(r)}`);
    if (plan.car) { const pl = await p.waitForFunction(() => ['planted', 'boom', 'defused'].includes(T.s().bomb.st) || (T.s().lastEnd && T.s().lastEnd.why === 'boom'), null, { timeout: 150000 }).then(() => true, () => false); C.ok(pl, `fakes: the fake carrying the bomb never planted it: ${JSON.stringify(r)}`); }
    C.ok(shot, `fakes: the fake players never shot (at the bots in their way): ${JSON.stringify(r)}`);
    // the end of the match in the dev room: the end screen and the host's buttons
    await ev(p, () => { T.s().noCheck = false; }); await ev(p, `window.END_SEEN = ${END_SEEN};`);
    await ev(p, async () => { const s = T.s(); s.botsFrozen = true; for (let r = 0; r < 40 && s.phase !== 'over'; r++) { if (s.phase === 'buy') s.H.ends = s.clock; else if (s.phase === 'live') s.hostEnd(s.att, 'wiped'); else if (s.phase === 'post') s.H.nextAt = s.clock; RS.sim(1 / 30); await new Promise(r => setTimeout(r, 150)); } });
    await sleep(800); const fe = await ev(p, () => END_SEEN());
    C.ok(fe.end && fe.again && fe.leave && fe.rows === fe.F && !fe.hud.length, `fakes: the end screen in the dev room: ${JSON.stringify(fe)}`);
    C.ok(!p.errors.length, 'fakes: page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
    console.log(`  fakes: seats ${JSON.stringify(seats)}, guns ${JSON.stringify(guns)} (${bought} bought a primary), ${JSON.stringify({ ...r, carrier: !!plan.car })}`);
  } catch (e) { C.ok(false, `fakes: ${e.message.slice(0, 300)}`); }
  finally { await b.close(); await host.close(); }
}
