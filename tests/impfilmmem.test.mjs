// THE VOTE DOESN'T FILL THE PHONE'S MEMORY (an upright phone hosting the pub, IMPOSTER, 8 fake players): an iPhone closed
// the game as the votes were counted. The throw-out film borrows the bodies already in the match (it used to make up to
// four new ones at once), gives every one of them back after, and nobody else's emote props are made ahead in Imposter.
import { launch, testRoom, sleep } from './lib/memsweep.mjs';
import { checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';

export default async function () {
  const C = checker('impfilmmem'), host = await startRoomHost(), b = await launch();
  try {
    const p = await testRoom(b, host, 8), ev = (f, a) => p.evaluate(f, a);
    await ev(() => document.getElementById('room-go').click()); await sleep(400);
    await ev(() => { document.querySelector('.scene[data-id="pub"]').click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }); await sleep(500);
    await ev(() => { const f = document.querySelector('.flip[data-id="roam"]'); f && f.click(); document.querySelector('.screen[data-s="mode"] .bigbtn').click(); }); await sleep(500);
    await ev(() => document.getElementById('go').click());
    await p.waitForFunction(() => { const st = document.getElementById('start'), g = window.RS && document.body.classList.contains('ready') && st && st.classList.contains('gone');
      if (g) { const bt = document.querySelector('#play-flat'); if (bt && bt.offsetParent) bt.click(); } return g && !RS.player.menuLock; }, null, { timeout: 240000, polling: 700 });
    await ev(() => { RS.renderer.render = () => {}; RS.newGame('imposter2'); });      // (no pictures needed)
    // (in the game proper: the loading screen gone, and everybody's body there. Nobody can deal, or be voted out, before that)
    await p.waitForFunction(() => RS.director.imposter && !RS.G.firstHeld && [...RS.net.players.values()].length >= 8 && [...RS.net.players.values()].every(q => q.avatar), null, { timeout: 120000, polling: 500 }); await sleep(3000);
    await ev(() => RS.director.imposter.phase === 'waiting' && RS.director.imposter.hostDeal());
    await p.waitForFunction(() => RS.director.imposter.phase === 'play', null, { timeout: 90000, polling: 500 }); await sleep(6000);
    const never = await ev(() => [...RS.net.players.values()].filter(q => q.avatar && !q.avatar.emote.never).length);
    C.ok(never === 0, `${never} other players are having all their emote props made ahead in Imposter`);
    await ev(() => { window.__made = []; const f = RS.net.makeAvatar; RS.net.makeAvatar = (o) => { __made.push(String(o.id)); return f(o); }; RS.director.imposter.H.killCD.forEach((v, k, m) => m.set(k, 1e9)); });
    for (const kind of ['eject', 'skip', 'tie']) {
      await ev(() => { const im = RS.director.imposter; im.H.emergCD = 0; im.H.emerg.set(im.me, 9); im.H.sabCD = 1e9; if (im.sab) im.send('imSabOff', { k: im.sab.k, by: im.me }); __made.length = 0; im.ask('imM', {}); });
      await p.waitForFunction(() => RS.director.imposter.phase === 'meeting', null, { timeout: 30000 }); await sleep(3500);
      const ej = await ev((kind) => { const im = RS.director.imposter, H = im.H, al = [...im.players.values()].filter(q => q.alive && !q.left), v = al.filter(q => q.id !== im.me && !q.realImp); H.votes = new Map();
        al.forEach((q, i) => H.votes.set(q.id, kind === 'skip' ? 'skip' : kind === 'tie' ? (i < 2 ? v[i].id : 'skip') : v[0].id)); im.hostEndMeeting(); return kind === 'eject' ? v[0].id : null; }, kind);
      const on = await p.waitForFunction(() => { const f = RS.director.imposter.film; return f && f.t > 1; }, null, { timeout: 30000 }).then(() => true, () => false);
      const r = await ev((ej) => { const im = RS.director.imposter, f = im.film, me = im.me; return { made: __made.slice(), victim: !ej || !!(f && f.victim && f.victim === RS.net.players.get(ej).avatar), seen: !!f && f.actors().every(a => a.c.rag.group.visible && !a.tag.visible),
        out: !!f && f.actors().every(a => Math.hypot(a.pos.x - 4.9, a.pos.z + 13.7) < 6), n: f ? f.actors().length : 0, looks: ej ? [...im.players.values()].filter(q => q.alive && !q.left && q.id !== ej).slice(0, 2).filter(q => q.id === me).length : 0 }; }, ej);
      C.ok(on && r.n === (ej ? 4 : 1), `${kind}: the film's cast isn't all there: ${JSON.stringify(r)}`);
      C.ok(r.victim && r.made.length <= 1 + r.looks, `${kind}: the vote made ${r.made.length} new bodies (${r.made.join(', ')}): the match already has them`);
      C.ok(r.seen && r.out, `${kind}: the film's cast isn't out the front, seen, with no name tags: ${JSON.stringify(r)}`);
      await p.waitForFunction(() => RS.director.imposter.phase === 'play', null, { timeout: 60000 }).catch(() => {}); await sleep(2500);
      const a = await ev((ej) => { const im = RS.director.imposter; return { phase: im.phase, film: !!im.film, kept: [...RS.net.players.values()].filter(q => q.avatar && q.avatar.film).length, ghost: !ej || !RS.net.players.get(ej).avatar.c.rag.group.visible,
        back: [...im.players.values()].filter(q => q.alive && !q.left && q.id !== im.me).every(q => { const np = RS.net.players.get(q.id), av = np && np.avatar; return av && av.c.rag.group.visible && av.down <= 0 && Math.hypot(av.pos.x - np.pose.h[0], av.pos.z - np.pose.h[2]) < 2.5; }) }; }, ej);
      C.ok(a.phase === 'play' && !a.film && !a.kept && a.ghost && a.back, `${kind}: after the film everyone isn't back in the pub as they were: ${JSON.stringify(a)}`);
      console.log(`  ${kind}: made ${r.made.length} (${r.made.join(', ')}), cast ${r.n}`);
    }
    // people out of sight are moved every third frame, people in sight every frame (js/imposter.js thinFar)
    const th = await ev(async () => { const im = RS.director.imposter, cam = im.g.camera, avs = [...RS.net.players.values()].map(q => q.avatar).filter(a => a && !a.impHidden), F = cam.position.clone(), bad = []; let thin = 0;
      for (let k = 0; k < 12; k++) { await new Promise(r => setTimeout(r, 300)); im.thinFar(); for (const a of avs) { const v = a.pos.clone().setY(a.pos.y - 0.3).project(cam), on = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1; cam.getWorldPosition(F);
        if (a.thin) { thin++; if (on && !a.walled) bad.push('thinned in plain sight'); } } } return { thin, bad: [...new Set(bad)] }; });
    C.ok(th.thin > 0 && !th.bad.length, `people out of sight aren't moved less often (or people in sight are): ${JSON.stringify(th)}`);
    // no food in Imposter: none of its shapes made in the background, till it's over
    const food = await ev(async () => { const F = await import(performance.getEntriesByType('resource').map(r => r.name).find(n => /\/js\/foods\.js/.test(n))), on = F.foodRest.hold === RS.director.imposter; RS.newGame('roam'); await new Promise(r => setTimeout(r, 1500)); return { on, off: !F.foodRest.hold, thin: [...RS.net.players.values()].filter(q => q.avatar && (q.avatar.thin || q.avatar.emote.never)).length }; });
    C.ok(food.on && food.off && !food.thin, `food's shapes should rest in Imposter only, and everyone be back as they were after it: ${JSON.stringify(food)}`);
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
