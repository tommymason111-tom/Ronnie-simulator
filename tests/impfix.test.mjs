// IMPOSTER'S FLAWS, FIXED (2.31.345: the owner's "make all the imposter amends", from the audit). Developer mode's test
// room on a phone held upright (390x844), on a local room server, with fake players (js/fakeplayers.js, FAKES=8: nine
// players, two imposters). Every message the fake players' own connections get is kept: that's what anyone else's phone
// gets. The host's game is the referee; each check fails on the game before the fixes:
//   1 voice: during play the living hear nobody and send to nobody, ghosts only ghosts; at a meeting a ghost isn't heard
//     by the living (voicechat.js gate, on stand-in connections: no real WebRTC in the test machine);
//   2 roles: no message before the end says who the imposters are or who killed who: each player's role is sealed for
//     them alone (impseal.js), a faithful fake can open its own and no-one else's, the requests to the host are sealed;
//   3 handover: hosting moves to a player of the faithful: the new referee still knows the imposters (they tell it,
//     sealed), the emergency meetings used and the sabotage cooldown (the last imRef), and the game carries on;
//   4 kills: the imposters' first kills are 6s apart, and nobody kills again for 7s after any kill;
//   5 refusals: a turned-down request gets an answer (imNo) its player can open; the role carries the real cooldown;
//   6 someone gone: everyone's told (imGone);
//   7 walls: no kill and no report through a wall (the button doesn't offer it, the host refuses it);
//   8 meetings: 20 seconds of talk before the vote opens;
//   9 ghosts can't fix a sabotage; someone who joins mid-game joins the faithful with jobs; the fake players report bodies,
//     sabotage, fix the lights and use the trapdoors; a game of three: the imposter has to get both; the jobs dealt grow
//     with the room.
//   10 the role card's five seconds go by the clock, with no frame drawn; 11 a phone that missed the deal, or never got its
//     role, asks again, and a new host gives none out till it knows who's who (the real thing, two phones: mpcatchup.test.mjs).
import fs from 'fs';
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';

export default async function () {
  const C = checker('impfix'), host = await startRoomHost(), b = await launch(), N = Number(process.env.FAKES) || 8;
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }), ev0 = (f, a) => p.evaluate(f, a);
    // (a step that throws is a failure, and the rest still run: each check is its own; on the game before the fixes they all fail)
    const ev = async (f, a) => { try { return await ev0(f, a); } catch (e) { C.ok(false, 'a step crashed: ' + String(e.message).split('\n')[0]); return {}; } };
    const ok = (f, msg) => { let r = false; try { r = f(); } catch (e) {} C.ok(r, msg); };
    await p.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {}
      // (every Imposter message each connection gets: the fake players' are anyone else's phone)
      const W = window.WebSocket; window.__frames = [];
      window.WebSocket = class extends W { constructor(...a) { super(...a); const url = String(a[0]); this.addEventListener('message', (e) => { if (typeof e.data === 'string' && e.data.includes('"t":"im') && window.__frames.length < 20000) window.__frames.push([url, e.data]); }); } }; });
    await p.goto(`http://game.local/index.html?devmp=${N}&relay=${encodeURIComponent(host.url)}`, { timeout: 240000 });
    const inRoom = await p.waitForFunction((n) => { const m = window.ronnieMP; return m && m.net && m.net.status === 'on' && m.net.players.size === n && [...m.net.players.values()].every(q => q.ready && q.char); }, N, { timeout: 120000, polling: 500 }).then(() => true, () => false);
    ok(() => inRoom, `the test room didn't fill with ${N} ready fake players`); if (!inRoom) return C.fails;
    await ev(() => document.getElementById('room-go').click()); await sleep(400);
    await ev(() => { document.querySelector('.scene[data-id="pub"]').click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }); await sleep(500);
    await ev(() => { const f = document.querySelector('.flip[data-id="roam"]'); f && f.click(); document.querySelector('.screen[data-s="mode"] .bigbtn').click(); }); await sleep(500);
    await ev(() => document.getElementById('go').click());
    await p.waitForFunction(() => { const st = document.getElementById('start'), inGame = window.RS && document.body.classList.contains('ready') && st && st.classList.contains('gone') && !RS.G.firstHeld;      // (its first frame drawn: till then the loading screen's over PLAY, nobody can tap it, and nothing in the game moves: up to 30 s on a slow machine)
      if (inGame) { const bt = document.querySelector('#play-flat'); if (bt && bt.offsetParent) bt.click(); } return inGame && !RS.player.menuLock; }, null, { timeout: 240000, polling: 700 });
    await ev(() => RS.newGame('imposter2'));
    await p.waitForFunction(() => window.RS && RS.director.imposter, null, { timeout: 120000, polling: 500 }); await sleep(3000);
    // the fake players stand still (they're moved by hand below); where anyone is, as the host sees it, can be set
    await ev(() => { const I = RS.director.imposter, bots = window.__fakes.bots; for (const x of bots) x.update = () => {};
      const P0 = I.posOf.bind(I); I.__pos = new Map(); I.posOf = (id) => I.__pos.get(id) || P0(id); window.__frames.length = 0; });

    // ---- the deal: the host and fake A the imposters
    const deal = await ev(async () => { const I = RS.director.imposter, [A] = window.__fakes.bots; I.nImp = 2; I.hostDeal({ imps: [I.me, A.id] });
      await new Promise(r => setTimeout(r, 300)); return { n: I.dealMsg.n, cdMe: I.H.killCD.get(I.me), cdA: I.H.killCD.get(A.id), myCD: I.killCD }; });
    await p.waitForFunction(() => window.__fakes.bots.every(x => x.im && x.im.role), null, { timeout: 20000, polling: 300 }).catch(() => {});
    ok(() => deal.n === 2 && Math.abs(deal.cdA - deal.cdMe - 6) < 0.01, `4: the two imposters' first kills aren't 6s apart: ${JSON.stringify(deal)}`);
    const cds = await ev(() => { const I = RS.director.imposter, A = window.__fakes.bots[0]; return { me: I.killCD, host: I.H.killCD.get(I.me), A: A.im && A.im.killCD, hostA: I.H.killCD.get(A.id) }; });
    ok(() => Math.abs(cds.me - cds.host) < 1 && Math.abs(cds.A - cds.hostA) < 1, `5: an imposter's kill cooldown on its own phone isn't the referee's: ${JSON.stringify(cds)}`);
    // ---- 10: the role card's five seconds go by the clock: not one frame reaches the game here, and it's still over in time
    const clock = await ev(async () => { const I = RS.director.imposter, t0 = performance.now(); I.introT = 5; let n = 0; I.update = () => { n++; }; while (I.phase === 'intro' && performance.now() - t0 < 9000) await new Promise(r => setTimeout(r, 100));
      const r = { phase: I.phase, s: Math.round((performance.now() - t0) / 100) / 10, held: n }; delete I.update; return r; });
    ok(() => clock.phase === 'play' && clock.s > 3.9 && clock.s < 8, `10: the role card (5s) waits for frames, not the clock: ${JSON.stringify(clock)}`);
    // (and a phone still behind its loading screen when the deal comes sees the whole of it once that's gone)
    const held = await ev(async () => { const I = RS.director.imposter, G = RS.G, t0 = performance.now(), at = I.phase; I.phase = 'intro'; I.introT = 1; I.introAt = performance.now() / 1000; I.update = () => {}; clearInterval(I.introI); I.introI = setInterval(() => I.introTick(0), 250); G.firstHeld = true; await new Promise(r => setTimeout(r, 2500));
      const under = I.phase; G.firstHeld = false; while (I.phase === 'intro' && performance.now() - t0 < 8000) await new Promise(r => setTimeout(r, 100)); const r = { at, under, then: I.phase, s: Math.round((performance.now() - t0) / 100) / 10 }; delete I.update; return r; });
    ok(() => held.under === 'intro' && held.then === 'play' && held.s < 6, `10: the role card ran out behind the loading screen, or never ended after it: ${JSON.stringify(held)}`);
    await ev(() => { RS.director.imposter.introT = 0.01; });
    await p.waitForFunction(() => { const I = RS.director.imposter; return I.phase === 'play' && !I.introOver; }, null, { timeout: 20000 }).catch(() => {});

    // ---- 2: what everyone else's phone can read of the deal
    const seal = await ev(async () => { const S = await import('./js/impseal.js'), I = RS.director.imposter, bots = window.__fakes.bots, hk = I.hk;
      const st = window.__frames.map(([u, d]) => [u, JSON.parse(d)]).filter(([u, m]) => m.t === 'imStart' && bots.some(x => u.includes(x.pid)));
      const R = {}; for (const [, m] of st) for (const [id, r] of Object.entries(m.r || {})) (R[id] = R[id] || []).push(r);      // (every deal that went out: on a slow machine the first goes before the keys are in, and each player's own is sent again)
      const crew = bots.filter(x => x.im && !x.im.imp), opened = crew.map(x => Object.values(R).filter(l => l.some(r => S.open(S.keyWith(x.keys, hk), r))).length);
      return { got: st.length, clear: st.some(([, m]) => 'imps' in m), nr: Object.keys(R).length, opened, crewKnow: crew.filter(x => x.im.imps.size).length, impKnows: bots[0].im && [...bots[0].im.imps].sort().join() === [I.me, bots[0].id].sort().join() }; });
    ok(() => seal.got && !seal.clear && seal.nr === N && seal.opened.every(n => n === 1) && !seal.crewKnow && seal.impKnows, `2: the deal tells others who the imposters are (or a role isn't sealed for its own player alone): ${JSON.stringify(seal)}`);

    // ---- 7: a wall between them: no kill, no report (a wall found in the pub: a thin box, a spot each side within reach)
    const wall = await ev(async () => { const { sightClear } = await import('./js/bubblesight.js'), { IMP } = await import('./js/imposter.js'), room = RS.room, v3 = (x, y, z) => RS.player.head.clone().set(x, y, z);
      for (const c of room.colliders || []) { if (!c || !c.min || !c.max || c.max.y < 2.2 || c.min.y > 0.2) continue; const sx = c.max.x - c.min.x, sz = c.max.z - c.min.z; if (Math.min(sx, sz) > 0.4 || Math.max(sx, sz) < 2) continue;
        const cx = (c.min.x + c.max.x) / 2, cz = (c.min.z + c.max.z) / 2, nx = sx < sz ? 1 : 0, nz = 1 - nx, d = Math.min(sx, sz) / 2 + 0.5;
        const a = v3(cx - nx * d, 1.6, cz - nz * d), q = v3(cx + nx * d, 1.6, cz + nz * d), o = v3(a.x - nx * 0.9, 1.6, a.z - nz * 0.9);
        if (Math.hypot(a.x - q.x, a.z - q.z) < IMP.KILL_R - 0.1 && !sightClear(room, a, q) && !sightClear(room, a, v3(q.x, 1.0, q.z)) && sightClear(room, a, o)) return { a: [a.x, a.z], q: [q.x, q.z], o: [o.x, o.z] }; }
      return null; });
    ok(() => !!wall, '7: no thin wall found in the pub to test through');
    if (wall) {
      const los = await ev((w) => { const I = RS.director.imposter, bots = window.__fakes.bots, V = (x, z, y = 1.6) => RS.player.head.clone().set(x, y, z), crew = bots.filter(x => !x.im.imp), v = crew[0].id;
        for (const x of bots) I.__pos.set(x.id, V(99, 99)); I.H.killCD.set(I.me, 0); I.H.gap = 0; I.killCD = 0; I.teleport(w.a[0], w.a[1]); I.__pos.set(I.me, V(...w.a)); I.__pos.set(v, V(...w.q));
        const btn = I.near().victim ? I.near().victim.id : null; I.lastNo = ''; I.hostIn('imK', { v }, I.me); const refused = I.players.get(v).alive, why = I.lastNo;
        I.bodies.push({ id: 'x', at: V(w.q[0], w.q[1], 0), found: false }); const rep = !!I.near().body; I.bodies[I.bodies.length - 1].at = V(w.o[0], w.o[1], 0); const repOpen = !!I.near().body; I.bodies.pop();
        I.__pos.set(v, V(...w.o)); const btnOpen = I.near().victim ? I.near().victim.id : null;
        return { btn, refused, why, rep, repOpen, btnOpen, v }; }, wall);
      ok(() => los.btn !== los.v && los.refused && /WALL/.test(los.why) && !los.rep, `7: a kill or report offered or allowed through a wall: ${JSON.stringify(los)}`);
      ok(() => los.btnOpen === los.v && los.repOpen, `7: in the open, no kill or report offered: ${JSON.stringify(los)}`);
    }

    // ---- 4 and 5: a kill; the other imposter (fake A) asks straight after: turned down (too soon), and told so, sealed
    const gap = await ev(async () => { const I = RS.director.imposter, bots = window.__fakes.bots, A = bots[0], crew = bots.filter(x => !x.im.imp), V = (x, z) => RS.player.head.clone().set(x, 1.6, z), h = RS.player.head;
      const v1 = crew[0].id, v2 = crew[1].id; I.__pos.set(I.me, V(0.9, 1.3)); I.__pos.set(v1, V(1.3, 1.3)); I.H.killCD.set(I.me, 0); I.H.gap = 0;
      I.hostIn('imK', { v: v1 }, I.me); const dead1 = !I.players.get(v1).alive, myCD = I.killCD;
      I.__pos.set(A.id, V(20, 20)); I.__pos.set(v2, V(20.4, 20)); I.H.killCD.set(A.id, 0); A.ask('imK', { v: v2 });
      await new Promise(r => setTimeout(r, 2500)); return { dead1, myCD, alive2: I.players.get(v2).alive, gap: I.H.gap, v1, v2 }; });
    ok(() => gap.dead1 && gap.alive2 && gap.gap > 3, `4: a second kill straight after the first wasn't stopped: ${JSON.stringify(gap)}`);
    const no = await ev(async () => { const S = await import('./js/impseal.js'), I = RS.director.imposter, A = window.__fakes.bots[0];
      const fr = window.__frames.filter(([u]) => u.includes(A.pid)).map(([, d]) => JSON.parse(d)), nos = fr.filter(m => m.t === 'imNo'), qs = fr.filter(m => m.t === 'imQ'), plain = fr.filter(m => m.t === 'imK');
      const mine = nos.map(m => Array.isArray(m.s) ? S.openAny(S.keyWith(A.keys, I.hk), m.s) : m).filter(Boolean);
      return { nos: nos.length, whys: mine.map(n => n.why), clearWhy: nos.some(m => m.why), plain: plain.length }; });
    ok(() => no.whys.some(w => /TOO SOON/.test(w)) && !no.clearWhy && !no.plain, `5: the imposter that was turned down wasn't told why (sealed), or asked in the clear: ${JSON.stringify(no)}`);
    const dead = await ev(async () => { const bots = window.__fakes.bots;
      const all = []; for (const [u, d] of window.__frames.concat()) { const m = JSON.parse(d); if (bots.some(x => u.includes(x.pid))) all.push(m); }
      return { n: all.filter(m => m.t === 'imDead').length, k: all.filter(m => m.t === 'imDead' && 'k' in m).length, who: all.filter(m => m.t === 'imBar' && ('who' in m || 'task' in m)).length, imps: all.filter(m => m.t !== 'imWin' && 'imps' in m).length }; });
    ok(() => dead.n > 0 && !dead.k && !dead.who && !dead.imps, `2: a message says who killed who, who did which job, or who the imposters are: ${JSON.stringify(dead)}`);

    // ---- 8 and 1 (meeting): the bell; a vote before the talking's done is turned down; a ghost isn't heard by the living
    const meet = await ev(async () => { const I = RS.director.imposter, bots = window.__fakes.bots, B = bots.filter(x => !x.im.imp && x.alive)[2]; I.H.emergCD = 0; I.emergCD = 0; I.hostIn('imM', {}, I.me);
      const talk = I.meeting ? I.meeting.open - performance.now() / 1000 : -1; I.lastNo = ''; I.hostIn('imV', { v: 'skip' }, I.me); const early = I.H.votes ? I.H.votes.size : -1, why = I.lastNo;
      window.__frames.length = 0; B.ask('imV', { v: 'skip' }); await new Promise(r => setTimeout(r, 1500)); const S = await import('./js/impseal.js');
      const bn = window.__frames.filter(([u]) => u.includes(B.pid)).map(([, d]) => JSON.parse(d)).filter(m => m.t === 'imNo').map(m => S.openAny(S.keyWith(B.keys, I.hk), m.s)).filter(Boolean);
      I.H.voteOpen = performance.now() / 1000 - 1; I.hostIn('imV', { v: 'skip' }, I.me); return { phase: I.phase, talk, early, why, bNo: bn.map(n => n.why + '/' + n.undo), after: I.H.votes && I.H.votes.has(I.me) }; });
    ok(() => meet.phase === 'meeting' && meet.talk > 15 && meet.talk <= 30 && meet.early === 0 && /VOTING OPENS/.test(meet.why) && meet.after, `8: the vote opens before 15-30s of talk: ${JSON.stringify(meet)}`);
    ok(() => meet.bNo.some(s => /VOTING OPENS.*\/vote/.test(s)), `5: a fake player's early vote wasn't turned down to it (and its vote undone): ${JSON.stringify(meet.bNo)}`);
    // (stand-in voice connections: one to a living player, one to the ghost)
    const voice = await ev(async (v1) => { const I = RS.director.imposter, vc = window.__voice, bots = window.__fakes.bots, live = bots.find(x => !x.im.imp && x.alive).id;
      const ctx = new AudioContext(), tr = ctx.createMediaStreamDestination().stream.getAudioTracks()[0]; vc.stream = new MediaStream([tr]);
      const mk = (id) => { const S = { track: tr, replaceTrack(t) { S.track = t; return Promise.resolve(); } }; const P = { id, sendOn: true, born: performance.now(), pc: { getSenders: () => [S], close() {}, connectionState: 'connected' }, audio: new Audio(), an: null, S }; vc.peers.set(id, P); return P; };
      const L = mk(live), G = mk(v1), look = () => { vc.measure(); return { toLive: !!L.S.track, toGhost: !!G.S.track, hearLive: L.audio.volume > 0, hearGhost: G.audio.volume > 0 }; };
      const meeting = look();
      I.hostEndMeeting(); I.H.resumeT = 0.01; await new Promise(r => setTimeout(r, 400)); for (let i = 0; i < 40 && I.phase !== 'play'; i++) await new Promise(r => setTimeout(r, 250));
      const play = look(); const me = I.mine(); me.alive = false; const ghost = look(); me.alive = true;
      vc.peers.delete(live); vc.peers.delete(v1); vc.stream = null; ctx.close(); return { phase: I.phase, meeting, play, ghost }; }, gap.v1);
    ok(() => voice.meeting.toLive && voice.meeting.hearLive && !voice.meeting.hearGhost, `1: at a meeting, the living don't hear each other or do hear a ghost: ${JSON.stringify(voice.meeting)}`);
    ok(() => voice.phase === 'play' && !voice.play.toLive && !voice.play.toGhost && !voice.play.hearLive && !voice.play.hearGhost, `1: during play, a living player's voice goes out or comes in: ${JSON.stringify(voice)}`);
    ok(() => voice.ghost.toGhost && voice.ghost.hearGhost && !voice.ghost.toLive && !voice.ghost.hearLive, `1: a ghost doesn't talk to ghosts only: ${JSON.stringify(voice.ghost)}`);

    // ---- 9: ghosts can't fix the lights, the living can (at the fuse box); 6: someone gone, everyone told
    const fix = await ev(async (v1) => { const I = RS.director.imposter, { FUSE } = await import('./js/imposter.js'), bots = window.__fakes.bots, B = bots.find(x => !x.im.imp && x.alive && x.id !== v1), V = (x, z) => RS.player.head.clone().set(x, 1.6, z);
      I.H.sabCD = 0; I.hostIn('imS', { k: 'lights' }, I.me); const on = !!I.sab; I.__pos.set(v1, V(...FUSE.at)); I.hostIn('imF', { k: 'lights' }, v1); const ghost = !!I.sab;
      I.__pos.set(B.id, V(FUSE.at[0] + 8, FUSE.at[1])); I.hostIn('imF', { k: 'lights' }, B.id); const far = !!I.sab; I.__pos.set(B.id, V(...FUSE.at)); I.hostIn('imF', { k: 'lights' }, B.id);
      return { on, ghost, far, fixed: !I.sab }; }, gap.v1);
    ok(() => fix.on && fix.ghost && fix.far && fix.fixed, `9: the lights fixed by a ghost (or from across the pub), or not by the living at the fuse box: ${JSON.stringify(fix)}`);
    const gone = await ev(async () => { const I = RS.director.imposter, bots = window.__fakes.bots, G = bots.filter(x => !x.im.imp && x.alive).pop(); window.__frames.length = 0; I.hostGone(G.id); await new Promise(r => setTimeout(r, 1500));
      const heard = bots.filter(x => x !== G && window.__frames.some(([u, d]) => u.includes(x.pid) && d.includes('"imGone"') && d.includes(G.id))).length; return { heard, of: bots.length - 1, left: I.players.get(G.id).left, id: G.id }; });
    ok(() => gone.heard === gone.of && gone.left, `6: someone gone wasn't told to everyone: ${JSON.stringify(gone)}`);

    // ---- 9: the fake players report a body, sabotage, fix the lights and use a trapdoor (their own play, run by hand)
    const bot = await ev(async () => { const { VENTS, FUSE } = await import('./js/imposter.js'), bots = window.__fakes.bots, A = bots[0], E = bots.find(x => !x.im.imp && x.alive), nav = RS.room.nav, calls = [], sent = [];
      for (const x of [A, E]) { x.ask = (k, m) => calls.push(x === A ? 'A:' + k : 'E:' + k); x.__send = x.send; x.send = (m) => { sent.push(m.t + (m.in != null ? ':' + m.in : '')); }; }
      E.pos = { x: 0.5, z: -3 }; E.im.bodies.set('zz', { x: 0.6, z: -3 }); for (let i = 0; i < 10; i++) E.imExtras(nav, 0.3); E.im.bodies.clear();
      E.im.sab = 'lights'; E.im.fixT = 0; E.pos = { x: FUSE.at[0], z: FUSE.at[1] }; E.imExtras(nav, 0.3); E.im.sab = null;
      A.im.bodies.clear(); A.im.sab = null; A.im.sabCD = 0; A.im.ventT = 0; A.imExtras(nav, 0.3);
      A.pos = { x: VENTS[0].at[0] + 0.3, z: VENTS[0].at[1] }; A.im.ventT = 0.01; for (let i = 0; i < 30; i++) A.imExtras(nav, 0.2);
      const at = [A.pos.x, A.pos.z]; for (const x of [A, E]) { x.send = x.__send; delete x.ask; } return { calls, sent, at, next: VENTS[1].at }; });
    ok(() => bot.calls.includes('E:imM') && bot.calls.includes('E:imF') && bot.calls.includes('A:imS') && bot.sent.includes('imVent:1') && bot.sent.includes('imVent:0') && Math.hypot(bot.at[0] - bot.next[0], bot.at[1] - bot.next[1]) < 0.1,
      `9: the fake players don't report, fix, sabotage or use the trapdoors: ${JSON.stringify(bot)}`);

    // ---- 3: hosting moves to one of the faithful (a fresh deal: fakes A and B the imposters). The new referee asks
    const hand = await ev(async () => { const I = RS.director.imposter, bots = window.__fakes.bots.filter(x => !I.players.get(x.id) || !I.players.get(x.id).left), [A, B, D] = bots;
      I.phase = 'waiting'; I.hostDeal({ imps: [A.id, B.id] }); await new Promise(r => setTimeout(r, 1500)); I.introT = 0.01; for (let i = 0; i < 40 && I.phase !== 'play'; i++) await new Promise(r => setTimeout(r, 250));
      I.H.emerg.set(D.id, 0); I.H.sabCD = 25; I.H.refT = 0; for (let i = 0; i < 240 && !(I.ref && I.ref.e && I.ref.e[D.id] === 0 && I.ref.sc > 20); i++) await new Promise(r => setTimeout(r, 250));      // (till the referee's last word (imRef) is out: 2.6 s went by without a frame on a slow machine)
      const imps = [A.id, B.id].sort().join(); I.becomeGuest(); I.oldH = null; I.roles = null; for (const q of I.players.values()) q.realImp = false; I.becomeHost();      // (as a phone of the faithful would: no notebook, no idea who the imposters are)
      for (let i = 0; i < 40 && !I.H.ready; i++) await new Promise(r => setTimeout(r, 250));
      return { ready: I.H.ready, phase: I.phase, imps: [...I.roles.imps].sort().join() === imps, emerg: I.H.emerg.get(D.id), sab: I.H.sabCD, kcd: [A.id, B.id].every(id => I.H.killCD.has(id)) }; });
    ok(() => hand.ready && hand.phase === 'play' && hand.imps && hand.emerg === 0 && hand.sab > 15 && hand.sab <= 25 && hand.kcd, `3: after a handover the referee forgot the game (imposters, meetings used, cooldowns): ${JSON.stringify(hand)}`);

    // ---- 11: nobody's left without a role: a phone still in the lobby (it missed the deal), or dealt in without its role (its key
    // was lost on the way), asks again at the host's next word (imRef); and a new host that doesn't know the imposters yet says nothing
    const heal = await ev(() => { const I = RS.director.imposter, sent = [], N = I.net, own = Object.prototype.hasOwnProperty.call(N, 'send'), s0 = N.send, ph = I.phase, ok0 = I.roleOk, ref = { t: 'imRef', e: {}, hk: I.hk };
      const say = (f) => { sent.length = 0; f(); I.helloAt = I.keyAt = -99; I.apply('imRef', ref); return sent.join(); }, ready = I.H.ready;
      N.send = (m) => { sent.push(m.t); }; I.host = false; const r = { missed: say(() => { I.phase = 'waiting'; }), noRole: say(() => { I.phase = 'play'; I.roleOk = false; }), fine: say(() => { I.roleOk = true; }), over: say(() => { I.phase = 'over'; I.roleOk = false; }) };
      I.host = true; I.phase = ph; I.roleOk = ok0; if (own) N.send = s0; else delete N.send; I.H.ready = false; r.early = Object.keys(I.dealRoles()).length; I.H.ready = ready; r.roles = Object.keys(I.dealRoles()).length; return r; });
    ok(() => heal.missed === 'imHello' && heal.noRole === 'imKey' && !heal.fine && !heal.over && heal.early === 0 && heal.roles > 0, `11: a player with no deal, or no role, doesn't ask again (or a new host hands out roles before it knows them): ${JSON.stringify(heal)}`);

    // ---- 9: a player who joins mid-game is dealt in, one of the faithful with jobs
    const before = await ev(() => RS.director.imposter.bar.total);
    await ev((n) => window.__fakes.set(n + 1), N);
    const joined = await p.waitForFunction(() => { const I = RS.director.imposter, x = window.__fakes.bots[window.__fakes.bots.length - 1]; return x.id && x.im && x.im.role && I.players.has(x.id); }, null, { timeout: 30000, polling: 500 }).then(() => true, () => false);
    const join = await ev(() => { const I = RS.director.imposter, x = window.__fakes.bots[window.__fakes.bots.length - 1], q = x.id && I.players.get(x.id); return { imp: x.im && x.im.imp, tasks: q ? q.tasks.length : 0, theirs: x.im ? x.im.tasks.length : 0, total: I.bar.total }; });
    ok(() => joined && join.imp === false && join.tasks > 0 && join.theirs === join.tasks && join.total === before + join.tasks, `9: someone who joined mid-game wasn't dealt in with jobs: ${JSON.stringify(join)}`);

    // ---- 9: the jobs grow with the room; a game of three (the imposter has to get both)
    const pool = await ev(async () => { const { taskPool, TASKS } = await import('./js/imposter.js'), room = (n) => [...new Set(taskPool(n).map(id => TASKS.find(t => t.id === id).room))];
      return { small: room(5), mid: room(10), big: room(20).length, all: new Set(TASKS.map(t => t.room)).size }; });
    ok(() => !pool.small.some(r => /RESTAURANT|BEER GARDEN|CAR PARK/.test(r)) && pool.mid.includes('RESTAURANT') && !pool.mid.some(r => /BEER GARDEN|CAR PARK/.test(r)) && pool.big === pool.all, `9: the jobs don't grow with the room: ${JSON.stringify(pool)}`);
    const three = await ev(async () => { const I = RS.director.imposter, R0 = I.roster.bind(I), bots = window.__fakes.bots, [A, X] = bots.filter(x => x.id && I.players.get(x.id) && !I.players.get(x.id).left).slice(-2);
      I.roster = () => R0().filter(q => q.id === I.me || q.id === A.id || q.id === X.id); I.phase = 'waiting'; I.hostDeal({ imps: [A.id] }); I.roster = R0; await new Promise(r => setTimeout(r, 400));
      const small = I.dealMsg.small, card = document.getElementById('imp-splash').textContent; I.introT = 0.01; for (let i = 0; i < 40 && I.phase !== 'play'; i++) await new Promise(r => setTimeout(r, 250));
      I.send('imDead', { v: X.id, k: A.id, p: [0, 0] }); I.hostCheck(); const after1 = I.phase; I.send('imDead', { v: I.me, k: A.id, p: [0, 0] }); I.hostCheck();
      return { small, card: /JUST THREE/i.test(card), after1, phase: I.phase, side: I.winMsg && I.winMsg.side, n: I.players.size }; });
    ok(() => three.small && three.card && three.n === 3 && three.after1 === 'play' && three.phase === 'over' && three.side === 'imposter', `9: a game of three ends at 1 v 1 (or the role card doesn't say): ${JSON.stringify(three)}`);
    ok(() => !p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
    console.log(`  ${N + 1} players: talk ${Math.round(meet.talk)}s, kill gap ${Number(gap.gap).toFixed(1)}s, ${seal.nr} sealed roles, handover kept ${hand.imps ? 'the imposters' : 'NOT the imposters'}`);
    await p.context().close();
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
