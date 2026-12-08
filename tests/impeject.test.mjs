// IMPOSTER: NO NAME TAGS, AND THROWN OUT OF THE PUB. A room (a phone host, a Quest guest in VR, two light bots): in the
// lobby everyone's name tag shows; once the game's on nobody's does (in the world: the vote screen still names people),
// and they're back after. Then four votes: skipped, a tie, someone who wasn't the imposter, the imposter. Each plays the
// throw-out film on both real games together (impeject.js: the right words for each, the film's own camera on the
// phone, the big screen in VR), with no page errors and no shader built while it plays; after it, nothing's left over
// the middle of the upright phone's screen. SHOT_DIR=... keeps frames of the film.
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { startBot } from './lib/bots.mjs';
import { ev, hostRoom, joinRoom, readyUp, pickGame, tapIn, freeRun } from './lib/room.mjs';
import fs from 'fs';

export default async function () {
  const C = checker('impeject'), host = await startRoomHost(), b = await launch(), dir = process.env.SHOT_DIR || null, bots = [];
  try {
    const save = (n, d) => { if (d) fs.writeFileSync(`${dir}/${n}.png`, Buffer.from(d.split(',')[1], 'base64')); };
    // a frame of the phone's film as it's seen: the film's camera, the letterbox, the card
    const SHOT = () => { const f = RS.director.imposter.film; if (!f || !f.cam) return null; RS.renderer.render(RS.scene, f.cam); const gl = RS.renderer.domElement, c = document.createElement('canvas'); c.width = innerWidth; c.height = innerHeight;
      const g = c.getContext('2d'); g.drawImage(gl, 0, 0, c.width, c.height); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height * 0.11); g.fillRect(0, c.height * 0.89, c.width, c.height * 0.11);
      const cv = document.querySelector('#imp-film canvas'), r = cv && cv.getBoundingClientRect(); if (r && r.width) g.drawImage(cv, r.left, r.top, r.width, r.height); return c.toDataURL('image/png'); };
    const watch = (p) => p.on('console', (m) => { if (/eject film/.test(m.text())) p.evaluate((t) => { (window.__ejw = window.__ejw || []).push(t.slice(0, 200)); }, m.text()).catch(() => {}); });
    const H = await newPage(b, { width: 390, height: 844, mobile: true }), Q = await newPage(b, { width: 640, height: 400, xr: true });
    for (const p of [H, Q]) { await p.goto('http://game.local/index.html?relay=' + encodeURIComponent(host.url), { timeout: 240000 }); await p.waitForFunction(() => !!(document.querySelector('.playbtn') && window.ronnieMenu), null, { timeout: 120000 }); await sleep(500); }
    watch(H); watch(Q);
    const code = await hostRoom(H, 'HOSTY', 'lewis'); await joinRoom(Q, code, 'QUESTY', 'chloe');
    for (const [i, n] of ['BOTA', 'BOTB'].entries()) { const bt = startBot(host.url, code, { name: n, char: ['harry', 'ethan'][i] }); bots.push(bt); await sleep(1200); bt.send({ t: 'ready', r: 1 }); }
    await H.waitForFunction(() => ronnieMP.net.players.size === 3, null, { timeout: 30000 });
    await readyUp(Q); await sleep(1200); await pickGame(H, 'pub', 'roam');
    for (const p of [H, Q]) await tapIn(p).catch(() => {});
    if (!(await ev(H, () => !!(window.RS && RS.director.imposter)))) await ev(H, () => RS.newGame('imposter'));      // (as a host changing the game: everyone follows)
    const st = (p) => ev(p, () => ({ screen: (document.querySelector('.screen.on') || {}).dataset?.s, ready: document.body.classList.contains('ready'), mode: window.RS && RS.director.mode, imp: !!(window.RS && RS.director.imposter) })).catch(e => String(e));
    for (const p of [H, Q]) await p.waitForFunction(() => window.RS && RS.director.imposter && document.body.classList.contains('ready'), null, { timeout: 240000, polling: 700 }).catch(async () => { throw new Error('not in Imposter: ' + JSON.stringify(await st(p)) + ' ' + p.errors.slice(0, 3).join(' | ')); });
    await ev(Q, () => RS.renderer.xr.setFramebufferScaleFactor(0.25)); await ev(Q, () => document.querySelector('#enter-vr').click());
    await Q.waitForFunction(() => RS.renderer.xr.isPresenting, null, { timeout: 40000 }).catch(() => C.ok(false, 'the Quest never got into VR'));
    for (const p of [H, Q]) await p.waitForFunction(() => [...RS.net.players.values()].filter(q => q.avatar && q.avatar.tag && q.pose).length >= 3, null, { timeout: 120000 }).catch(() => {});
    for (const p of [H, Q]) await freeRun(p);      // (the game runs without drawing: two software-drawn games; the shots draw their own frames)
    await sleep(2000);
    // the world's name tags: every other player's (and anything else of theirs with a name on it)
    const tags = (p, inGame = false) => ev(p, (inGame) => { const out = []; RS.scene.traverse(o => { if (o.isSprite && o.parent && o.visible && (o.userData.remoteRonnie || [...RS.net.players.values()].some(q => q.avatar && q.avatar.tag === o))) { if (inGame && [...RS.net.players.values()].some(q => q.avatar && q.avatar.tag === o && q.avatar.tagLOS)) return;      /* (Imposter: a name shows only while you have a clear line to them (main.js tagLOS, impnames.test.mjs): those aren't counted, any other tag is) */ let v = true; for (let x = o; x; x = x.parent) if (!x.visible) v = false; if (v) out.push(o.id); } }); return out.length; }, inGame);
    for (const p of [H, Q]) C.ok(await tags(p) >= 2, `${p === H ? 'phone' : 'Quest'}: no name tags in the lobby (${await tags(p)})`);
    // the game: roles dealt; no tags anywhere
    await ev(H, () => { const m = RS.director.imposter; m.hostDeal(); });
    for (const p of [H, Q]) await p.waitForFunction(() => ['intro', 'play'].includes(RS.director.imposter.phase), null, { timeout: 30000 });
    await sleep(2500);
    for (const p of [H, Q]) C.ok(await tags(p, true) === 0, `${p === H ? 'phone' : 'Quest'}: ${await tags(p, true)} name tags showing during Imposter`);
    await H.waitForFunction(() => RS.director.imposter.phase === 'play', null, { timeout: 30000 }).catch(() => {});
    const ids = await ev(H, () => { const m = RS.director.imposter; return [...m.players.values()].map(q => ({ id: q.id, imp: q.realImp, name: q.name })); });
    const me = await ev(H, () => RS.director.imposter.me), qid = await ev(Q, () => RS.director.imposter.me);
    const imp = ids.find(x => x.imp), inno = ids.find(x => !x.imp && x.id !== me && x.id !== qid);
    C.ok(imp && inno, 'no imposter or no innocent bot: ' + JSON.stringify(ids));
    const programs = (p) => ev(p, () => RS.renderer.info.programs.length), progNames = (p) => ev(p, () => RS.renderer.info.programs.map(q => q.name + ':' + q.cacheKey));
    const VOTES0 = [['skip', { ej: null, wasImp: false, tie: false }, /NOBODY GOT THROWN OUT/, /SKIPPED/], ['tie', { ej: null, wasImp: false, tie: true }, /NOBODY GOT THROWN OUT/, /TIE/],
      ['not', { ej: inno && inno.id, wasImp: false, tie: false }, /WAS NOT THE IMPOSTER/, /THROWN OUT OF THE OYSTERFLEET/], ['imp', { ej: imp && imp.id, wasImp: true, tie: false }, /WAS THE IMPOSTER/, /THROWN OUT OF THE OYSTERFLEET/]];
    const VOTES = process.env.ONLY ? VOTES0.filter(v => process.env.ONLY.split(',').includes(v[0])) : VOTES0;      // (ONLY=imp: just the votes you name, to iterate)
    for (const [kind, res, want, want0] of VOTES) {
      await ev(H, () => { const m = RS.director.imposter; m.H.emergCD = 0; m.emergCD = 0; m.H.emerg.set(m.me, 9); m.ask('imM', {}); });
      for (const p of [H, Q]) await p.waitForFunction(() => RS.director.imposter.phase === 'meeting', null, { timeout: 90000 }).catch(() => C.ok(false, kind + ': no meeting'));
      await sleep(3000);
      const ex0 = await ev(H, () => RS.renderer.toneMappingExposure);
      const pr0 = [await programs(H), await programs(Q)]; const pn0 = await progNames(Q);
      await ev(H, () => { const iv = setInterval(() => { const f = RS.director.imposter.film; if (f && f.t >= 0) { RS.__noFree = true; clearInterval(iv); } }, 10); });      // (the phone's clock held from the film's start: stepped below)
      await ev(H, (r) => { const m = RS.director.imposter, alive = [...m.players.values()].filter(q => q.alive && !q.left && q.id !== r.ej && q.realImp).length; m.H.votes = null; m.H.resumeT = 10.7; m.send('imRes', { votes: [], ...r, impsLeft: alive }); }, res);
      // both games: the film starts after the vote result, plays, and ends
      await H.waitForFunction(() => RS.__noFree, null, { timeout: 30000 }).catch(() => {}); await ev(H, () => { for (let n = 0; n < 12; n++) RS.sim(1 / 30, 1 / 30); });
      for (const p of [H, Q]) await p.waitForFunction(() => { const f = RS.director.imposter.film; return f && f.t > 0.3; }, null, { timeout: 90000 })      /* (a software-drawn headset is slow to film its screen) */.catch(async () => C.ok(false, `${kind}: the film didn't start on the ${p === H ? 'phone' : 'Quest'}: ` + JSON.stringify(await ev(p, () => { const m = RS.director.imposter, f = m.film; return { phase: m.phase, film: !!f, t: f && f.t, res: !!(m.meeting && m.meeting.res), warn: window.__ejw || [] }; }).catch(e => String(e)))));
      const words = async (p) => ev(p, () => { const f = RS.director.imposter.film; return f ? f.lines.join(' | ') + ' | ' + f.left + ' | ' + f.quip : ''; });
      for (const p of [H, Q]) { const w = await words(p); C.ok(want.test(w) && want0.test(w), `${kind}: wrong words on the ${p === H ? 'phone' : 'Quest'}: ${w}`); }
      const flat = await ev(H, () => { const f = RS.director.imposter.film; let inScene = false; if (f) for (let o = f.set.grp; o; o = o.parent) if (o === RS.scene) inScene = true; return { cam: !!(f && f.cam), over: !!document.getElementById('imp-film'), set: inScene && f.set.grp.visible }; }), vr = await ev(Q, () => { const m = RS.director.imposter; return { cam: !!(m.film && m.film.cam), panel: m.panel.mesh.visible, xr: RS.renderer.xr.isPresenting, cur: !!m.panel.cur, me: m.me, alive: !!(m.mine() && m.mine().alive), fv: m.film && m.film.vr }; });
      C.ok(flat.cam && flat.over && flat.set && !vr.cam && vr.panel, `${kind}: phone ${JSON.stringify(flat)}, Quest ${JSON.stringify(vr)} (the phone films with its own camera; VR on a screen, its camera left alone)`);
      let typed = 0;
      for (const [i, tt] of [1.2, 2.6, 3.4, 4.8, 6.6].entries()) { await ev(H, (tt) => { RS.__noFree = true; const f = RS.director.imposter.film; for (let n = 0; f && f.t >= 0 && f.t < tt && n < 400; n++) RS.sim(1 / 30, 1 / 30); }, tt);      // (the phone's clock held for the shots, stepped to each moment)
        typed = Math.max(typed, await ev(H, () => (RS.director.imposter.film || {}).typedNow || 0)); if (dir && (kind === 'imp' || kind === 'skip' || i === 3)) save(`impeject-${kind}-${i}`, await ev(H, SHOT)); }
      await ev(H, () => { RS.__noFree = false; });
      if (kind !== 'skip' && kind !== 'tie') console.log('  landed: ' + await ev(H, () => { const f = RS.director.imposter.film; return f && f.rest ? JSON.stringify(f.rest.toArray().map(v => +v.toFixed(2))) : '-'; }));
      if (dir && kind === 'imp') save('impeject-vr', await ev(Q, () => RS.director.imposter.panel.cv.toDataURL('image/png')));
      // the long look back (a victim's): lit brighter than the game, and nothing (a parked car) between the lens and the body
      if (kind === 'not' || kind === 'imp') {
        const v = await ev(H, () => { const f = RS.director.imposter.film; if (!f || !f.cam || !f.rest) return null; const c = f.cam.position, bl = RS.director.imposter.g.room.blockers || [], aim = f.rest, hit = (x, y, z) => bl.some(b => (b.y1 ?? 2) > y && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1);
          let blocked = 0; for (let i = 0; i <= 20; i++) { const k = i / 20; if (hit(c.x + (aim.x - c.x) * k, c.y + (aim.y + 0.4 - c.y) * k, c.z + (aim.z - c.z) * k)) blocked++; }
          return { blocked, ex: RS.renderer.toneMappingExposure, at: [c.x, c.y, c.z].map(x => +x.toFixed(1)), body: [aim.x, aim.z].map(x => +x.toFixed(1)) }; });
        C.ok(v && v.blocked === 0, `${kind}: a parked car or wall hides the thrown-out body from the film's camera: ${JSON.stringify(v)}`);
        C.ok(v && v.ex > ex0 * 1.3, `${kind}: the film is as dark as the game (exposure ${v && v.ex} vs ${ex0})`);
      }
      C.ok(typed > 30, `${kind}: the verdict wasn't typed out (${typed} letters)`);
      const pr1 = [];      // (counted just before the film ends: a ghost made after it (the one thrown out) isn't the film's)
      for (const p of [H, Q]) { await p.waitForFunction(() => { const f = RS.director.imposter.film; return !f || f.t > 7.2; }, null, { timeout: 60000, polling: 30 }).catch(() => {}); pr1.push(await programs(p)); }
      for (const p of [H, Q]) await p.waitForFunction(() => !RS.director.imposter.film, null, { timeout: 30000 }).catch(() => C.ok(false, kind + ': the film never ended'));
      C.ok(pr1[0] === pr0[0] && pr1[1] === pr0[1], `${kind}: shaders built during the film (phone ${pr0[0]} -> ${pr1[0]}, Quest ${pr0[1]} -> ${pr1[1]}: ${(await progNames(Q)).filter(n => !pn0.includes(n)).map(n => { const a = n.split(','), b = (pn0.find(o => o.split(':')[0] === n.split(':')[0]) || '').split(','); return n.split(':')[0] + ' ' + a.map((x, i) => x !== b[i] ? i + '=' + x + '/' + b[i] : '').filter(Boolean).join(' ').slice(0, 300); }).join(' ; ')})`);
      C.ok(Math.abs(await ev(H, () => RS.renderer.toneMappingExposure) - ex0) < 1e-6, `${kind}: exposure not put back after the film`);
      if (kind === 'imp') break;
      for (const p of [H, Q]) await p.waitForFunction(() => RS.director.imposter.phase === 'play', null, { timeout: 30000 }).catch(() => C.ok(false, kind + ': never back to play'));
      // the middle of the upright phone: clear again (nothing of the film's left)
      const mid = await ev(H, () => { const hits = new Set(); for (let x = 0.32; x <= 0.68; x += 0.06) for (let y = 0.32; y <= 0.68; y += 0.06) { const e = document.elementFromPoint(innerWidth * x, innerHeight * y); if (e && e.tagName !== 'CANVAS' && e !== document.body && e.id !== 'game') hits.add(e.id || e.className || e.tagName); } return [...hits]; });
      C.ok(!mid.length, `${kind}: things over the middle of the phone after the film: ${mid.join(', ')}`);
      C.ok(await tags(H, true) === 0, `${kind}: name tags back during the game after the film`);
    }
    // out of Imposter: the tags are back
    await ev(H, () => RS.newGame('roam0'));
    for (const p of [H, Q]) await p.waitForFunction(() => !RS.director.imposter && document.body.classList.contains('ready'), null, { timeout: 120000 }).catch(() => {});
    await sleep(3000);
    for (const p of [H, Q]) C.ok(await tags(p) >= 2, `${p === H ? 'phone' : 'Quest'}: name tags not back after Imposter (${await tags(p)})`);
    for (const p of [H, Q]) C.ok(!p.errors.length, `${p === H ? 'phone' : 'Quest'}: page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { for (const bt of bots) bt.stop(); await b.close(); await host.close(); }
  return C.fails;
}
