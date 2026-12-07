// YOUR OWN CHARACTER, SEEN (multiplayer, playing as anyone; a phone held upright, at MEDIUM, a headset's tier):
//   1. your own body at full detail whenever a camera sees it: an emote's camera (its head is there from the emote's
//      first frame), or any camera further off (a headset watching it from out front, a film shot): never its far model
//   2. Ben's ink film ("Ben takes you to Turkey") calls you by your character's name (Tommy isn't in SQUAD: it said RON),
//      and the squad's lines to "Ron" use your name too
//   3. its first panel has you full body beside Ben from its first frame (it was your head on a table), even straight
//      after switching character (the film waits on its dark first frame for your picture)
// RIG=0: the old cut-piece bodies (sessionStorage rs_rig = '0'). CHARS=tommy,lewis: only those.
import { launch, newPage, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';

export default async function () {
  const C = checker('emoteself'), host = await startRoomHost(), b = await launch();
  try {
    const H = await newPage(b, { width: 390, height: 844, mobile: true });
    const ev = (f, a) => H.evaluate(f, a), cl = (s) => ev((s) => document.querySelector(s).click(), s);
    await H.goto('http://game.local/index.html', { timeout: 120000, waitUntil: 'domcontentloaded' });
    await ev((rig) => { localStorage.setItem('rs_quality', 'medium'); if (rig) sessionStorage.setItem('rs_rig', rig); }, process.env.RIG || '');
    await H.goto('http://game.local/index.html?x=1&relay=' + encodeURIComponent(host.url), { timeout: 120000, waitUntil: 'domcontentloaded' }); await sleep(2000);
    await cl('.playbtn'); await sleep(300); await cl('#pick-multi'); await sleep(300);
    await ev(() => { localStorage.setItem('rs_uname', 'SELFY'); document.querySelector('#char-grid .mate[data-id="tommy"]').click(); }); await cl('#char-next'); await sleep(300);
    await cl('#mp-host2'); await H.waitForFunction(() => window.ronnieMP && ronnieMP.net && ronnieMP.net.status === 'on', null, { timeout: 30000 });
    await cl('#room-go'); await sleep(400); await ev(() => document.querySelector('.scene[data-id="garden"]').click()); await sleep(300);
    await ev(() => document.querySelector('.screen[data-s="place"] .bigbtn').click()); await sleep(500);
    await ev(() => { const f = document.querySelector('.flip[data-id="roam"]'); f && f.click(); const solo = document.querySelector('#mode-grid .mp-step [data-v="roam0"]'); solo && solo.click(); document.querySelector('.screen[data-s="mode"] .bigbtn').click(); });
    await sleep(800); await ev(() => { const g = document.querySelector('#go'); if (g && g.offsetParent) g.click(); });      // (the ready card)
    await H.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 180000 });
    await ev(() => document.getElementById('play-flat').click()); await sleep(2000);
    await ev(() => RS.renderer.setAnimationLoop(null));
    const ids = await ev(() => { document.getElementById('pause-char').click(); return [...document.querySelectorAll('#pause-char-grid button')].map(b => b.dataset.id); });
    const only = (process.env.CHARS || '').split(',').filter(Boolean), list = only.length ? ids.filter(i => only.includes(i)) : ids;
    await ev(() => document.querySelector('#pause-char-grid button.cur').click());
    console.log('  characters: ' + list.join(' '));
    for (const ch of list) {
      const r = await ev(async (ch) => {
        const out = { ch }, nap = (ms) => new Promise(r => setTimeout(r, ms));
        if (RS.net.char !== ch) { document.getElementById('pause-char').click(); const bt = document.querySelector(`#pause-char-grid button[data-id="${ch}"]`); if (!bt || bt.disabled) return { ch, skip: true }; bt.click(); }
        // ---- 2 + 3: Ben's film, straight after switching (your picture not loaded yet: it waits for it)
        // (as in a game: Ben's card first, two seconds, then the film)
        RS.attackFx.showCard({ key: 'turkey', name: 'Ben', title: 'BEN TAKES YOU TO TURKEY!', sub: 'TO GET YOUR HAIRLINE DONE', vs: 'YOU' }); await nap(2000); RS.attackFx.hideCard && RS.attackFx.hideCard();
        window.__inkTexts = new Set(); window.__inkTurkeyLog = []; const v = RS.attackFx.victim(); out.name = v.name;
        RS.attackFx.cutscene('turkey', 6.4); const t0 = performance.now();
        for (let i = 0; i < 400 && RS.attackFx.cut && (window.__inkTurkeyLog.length === 0 || window.__inkTurkeyLog[window.__inkTurkeyLog.length - 1].t < 1.45); i++) { RS.attackFx.updateCutscene(1 / 30); await nap(15); const l = window.__inkTurkeyLog; if (!out.shot && l.length && l[l.length - 1].t > 1.0) { const cv = document.getElementById('ink-film'); out.shot = cv ? cv.toDataURL('image/jpeg', 0.7) : ''; } }
        RS.attackFx.endCutscene();
        const L = window.__inkTurkeyLog; out.first = L[0] || null; out.heads = L.filter(e => e.body === 'head').length; out.noBen = L.filter(e => !e.ben).length; out.frames = L.length; out.waited = Math.round(performance.now() - t0);
        out.texts = [...window.__inkTexts];
        // the squad's line to Ron, from one of them
        const sq = RS.cast.find(c => c && !c.mpPuppet && c.rag && c.rag.mesh && c.say);
        if (sq) { globalThis.RS_ATKSCENE = false; sq.speakT = 0; sq.voicePending = false; sq.say('Oi! Ron! Stay there, Ronnie!', 6); await nap(50); out.squadLine = sq.bubbleText; }
        // ---- 1: your own body
        if (ch !== 'ronnie') {
          for (let i = 0; i < 600; i++) { const sb = RS.selfBody(); if (sb && sb.c.rag && sb.c.rag.mesh && sb.c.rag.qlod) break; RS.sim(1 / 30, 1 / 30); await nap(20); }
          const sb = RS.selfBody(), rag = sb && sb.c.rag;
          if (!rag || !rag.mesh) { out.noBody = true; return out; }
          RS.sim(0.5, 1 / 30); RS.mp.emoteCool = 0; RS.mp.emote('griddy'); RS.sim(1 / 30, 1 / 30);
          const hb = rag.bones[rag.list.indexOf(rag.parts.head)]; out.head1 = +(hb ? hb.scale.x : 0).toFixed(3);      // (the pose the emote camera's first frame draws)
          const cam = RS.emoteCamAt(); out.cam = !!cam;
          const Q = await import('./js/quality.js'), q = rag.qlod, pb = rag.parts.pelvis.body;
          out.levels = q.levels.length;
          const far = new RS.THREE.PerspectiveCamera(60, 0.46, 0.05, 200); far.position.set(pb.position.x + 6.5, pb.position.y + 0.5, pb.position.z); far.lookAt(pb.position.x, pb.position.y, pb.position.z); far.updateMatrixWorld();
          for (let i = 0; i < 4; i++) Q.frame(1 / 30, true, far);
          out.farLevel = q.cur; out.farShadow = !rag.mesh.userData.shad || rag.mesh.castShadow;      // (a body whose level casts a shadow keeps casting it)
          for (let i = 0; i < 300 && sb.emote && sb.emote.active; i++) { RS.sim(1 / 30, 1 / 30); RS.emoteCamAt(); }
          out.headAfterFirst = !!rag.hideHead;      // (the head stays drawn while the emote camera eases back (c57c24df, ecRet): hidden again within a second, never left on)
          for (let i = 0; i < 40 && !rag.hideHead; i++) { RS.sim(1 / 30, 1 / 30); RS.emoteCamAt(); }
          out.headAfter = !!rag.hideHead;
        }
        return out; }, ch);
      const exp = ch === 'ronnie' ? 'RON' : null;
      if (process.env.SHOTS && r.shot) (await import('fs')).writeFileSync(`${process.env.SHOTS}/ink_${ch}.jpg`, Buffer.from(r.shot.split(',')[1], 'base64'));
      console.log('  ' + JSON.stringify({ ...r, shot: undefined, texts: r.texts && r.texts.join(' | ') }));
      if (r.skip) continue;
      C.ok(r.name && (ch === 'ronnie' ? r.name === 'Ron' : !/^ron(nie)?$/i.test(r.name)), `${ch}: Ben's film calls you "${r.name}"`);
      C.ok(r.texts.length && r.texts.every(s => ch === 'ronnie' || !/\bRON(NIE)?\b/.test(s)), `${ch}: Ben's film still says RON: ${r.texts.join(' | ')}`);
      C.ok(r.texts.some(s => s.includes((exp || r.name.toUpperCase()) + '. TURKEY. NOW.')), `${ch}: Ben's opening line isn't to ${r.name}: ${r.texts.join(' | ')}`);
      C.ok(r.first && r.first.body !== 'head' && r.first.ben, `${ch}: the film's first frame isn't both of you full body: ${JSON.stringify(r.first)}`);
      C.ok(!r.heads && !r.noBen, `${ch}: ${r.heads} frames of the first panel had you as a head on the table (${r.noBen} without Ben's picture)`);
      if (ch !== 'ronnie') C.ok(r.squadLine && !/\bRon(nie)?\b/.test(r.squadLine) && r.squadLine.includes(r.name), `${ch}: the squad's line to you says: ${r.squadLine}`);
      if (ch === 'ronnie') continue;
      C.ok(!r.noBody, `${ch}: your own body never loaded`);
      if (r.noBody) continue;
      C.ok(r.cam, `${ch}: no emote camera`);
      C.ok(r.head1 > 0.5, `${ch}: your head is missing on the emote camera's first frame (head scale ${r.head1})`);
      C.ok(r.farLevel === 0 && r.farShadow, `${ch}: your own body seen from 6.5 m is at its far level ${r.farLevel} of ${r.levels} (shadow ${r.farShadow}): want full detail`);
      C.ok(r.headAfter, `${ch}: your head didn't hide again after the emote (you'd see the inside of it)`);
    }
    C.ok(!H.errors.length, 'page errors: ' + [...new Set(H.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); await host.close(); }
  return C.fails;
}
