// EVERY GAME MODE'S OWN SCREENS, on an upright phone and an iPad: the end of the game (each mode's receipt and its
// buttons), the boss fight's name plate and its win, Date Night's film cards, Search & Destroy's scoreboard, shop and
// final score, and in a room (the developer test room's fake players) the READY card, Imposter's role card, vote screen
// and end card (both sides), Prop Hunt's round card, round scores and final scores, and the warm-up bar. Each screen:
//   - ONE frame: nothing round the mode's box in a different colour (the owner's photo: a yellow outline round
//     Imposter's red end card, from the shared popup styles)
//   - no text cut off or on other text (lib/textcheck.js), every button on screen and pressable (lib/btncheck.js)
//   - hardly any emoji in its writing (drawn icons and words instead): at most EMOJI_MAX
// SIZES=phone,ipad  ONLY=solo,snd,room  SHOTS=<folder> (a picture of every screen at every size)
import fs from 'fs';
import path from 'path';
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';

const LIBS = ['btncheck.js', 'textcheck.js', 'menucheck.js'].map(f => fs.readFileSync(new URL('./lib/' + f, import.meta.url), 'utf8'));
const SIZES = [[390, 844, 'phone'], [820, 1180, 'ipad']].filter(s => !process.env.SIZES || process.env.SIZES.includes(s[2]));
const ONLY = (process.env.ONLY || 'solo,snd,room').split(','), SHOTS = process.env.SHOTS, EMOJI_MAX = 1;
const SOLO = [['pub', 'roam'], ['pub', 'runpub'], ['garden', 'bbq'], ['restaurant', 'date'], ['bedroom', 'chonkoff'], ['garden', 'boss'], ['shop', 'sweep']];

export default async function () {
  const C = checker('modemenus'), b = await launch(); let host = null;
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const settle = (p) => p.waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running' || (a.effect && a.effect.getTiming && a.effect.getTiming().iterations === Infinity)), null, { timeout: 5000, polling: 150 }).catch(() => {});
  // one screen at every size: { root: what's on it (DOM), box: the mode's box (its frame), canvas: a canvas it's drawn on, buttons }
  const look = async (p, tag, o0) => { const { redraw, ...o } = o0;
    for (const [w, h, sz] of SIZES) {
      await p.setViewportSize({ width: w, height: h }); await sleep(500); await settle(p);
      if (redraw) await p.evaluate(redraw).catch(() => {});
      const r = await p.evaluate(async ({ root, box, canvas, buttons }) => {
        const out = { frame: [], text: [], btn: [], emoji: 0, words: '' };
        const R = root && document.querySelector(root), B = box && document.querySelector(box), cv = typeof canvas === 'string' ? document.querySelector(canvas) : null;
        const cvs = canvas === 'receipt' ? RS.director.rc : cv;
        if (box) out.frame = B ? window.__frameCheck(B) : [`${box} isn't there`];
        if (root) { if (!R) out.text.push({ kind: 'missing', text: root }); else {
          out.text = window.__textCheck(R).filter(t => t.kind !== 'covered by other text' || /button/i.test(t.where));
          const vis = [...R.querySelectorAll('*')].filter(e => e.offsetParent || getComputedStyle(e).position === 'fixed').map(e => [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.nodeValue).join('')).join(' ');
          out.words += vis; } }
        if (buttons !== false && root && R) out.btn = await window.__btnCheck(R);
        if (cvs) out.words += ' ' + window.__canvasText(cvs).join(' ');
        out.emoji = window.__emoji(out.words); out.words = out.words.replace(/\s+/g, ' ').slice(0, 200); return out;
      }, o);
      C.ok(!r.frame.length, `${sz} ${tag}: two frames: ${r.frame.slice(0, 2).join(' | ')}`);
      C.ok(!r.text.length, `${sz} ${tag}: text cut off: ${r.text.slice(0, 3).map(x => `"${x.text}" ${x.kind}${x.by ? ' by "' + x.by + '"' : ''}`).join(' | ')}`);
      C.ok(!r.btn.length, `${sz} ${tag}: buttons: ${r.btn.slice(0, 3).map(x => `${x.what} ${x.why}`).join(' | ')}`);
      C.ok(r.emoji <= EMOJI_MAX, `${sz} ${tag}: ${r.emoji} emoji (at most ${EMOJI_MAX}): ${r.words.slice(0, 120)}`);
      if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${sz}-${tag.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png`), timeout: 120000 }).catch(e => console.log('  (no picture: ' + e.message.slice(0, 60) + ')'));
      console.log(`  ${sz} ${tag}: frame ${r.frame.length} text ${r.text.length} buttons ${r.btn.length} emoji ${r.emoji}`);
    }
  };
  const page = async (o = {}) => { const p = await newPage(b, { width: 390, height: 844, mobile: true, ...o }); for (const l of LIBS) await p.addInitScript(l); return p; };
  const errs = (p, tag) => C.ok(!p.errors.length, `${tag}: page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | '));
  const gameEnd = async (p, tag) => {
    await p.evaluate(() => RS.director.end());
    await p.waitForFunction(() => document.body.classList.contains('gameover'), null, { timeout: 30000 }).catch(() => {}); await sleep(4500);      // (the awards stamp on)
    await look(p, `${tag} end`, { root: '#over', canvas: 'receipt', redraw: () => { const d = RS.director; if (d.lastLines) { const k = d.receiptT; d.showReceipt(d.lastLines); d.receiptT = k; } } });
  };
  try {
    // ------------------------------------------------------------ on your own: every mode's end, the boss fight, Date Night
    if (ONLY.includes('solo')) for (const [place, mode] of SOLO) { const p = await page();
      try {
        await startGame(p, { place, mode }); await sleep(1000);
        if (mode === 'boss') {
          await p.evaluate(() => { const B = RS.director.boss; B.startIntro(); });
          await p.waitForFunction(() => document.querySelector('#boss-intro.plate'), null, { timeout: 15000 }).catch(() => {});
          await p.evaluate(() => { RS.director.boss.inIntro = false; });      // (held on its name plate)
          await look(p, 'boss intro', { root: '#boss-intro', buttons: false });
          await p.evaluate(() => { const B = RS.director.boss; B.introEl.className = ''; document.body.classList.remove('boss-cine'); B.finish(true); B.overT = -1e9; });
          await sleep(900); await look(p, 'boss win', { root: '#boss-over', buttons: false });
          await p.evaluate(() => { const B = RS.director.boss; B.overEl.className = ''; });
        }
        if (mode === 'date') {
          await p.evaluate(() => { const D = RS.director.date; D.ui.title('\uE071', 'THE LOOK', 'Eat while she isn\'t looking'); D.titleT = 1e9; });
          await sleep(700); await look(p, 'date film card', { root: '#dn .dn-title', buttons: false });
          await p.evaluate(() => { const D = RS.director.date; D.ui.title(null); D.ui.ready(['Eat when she looks away', 'Stop when she turns round']); });
          await sleep(700); await look(p, 'date get ready', { root: '#dn .dn-ready', box: '#dn .dn-ready', buttons: false });
          await p.evaluate(() => RS.director.date.ui.ready(null));
        }
        await gameEnd(p, mode);
        errs(p, mode);
      } catch (e) { C.ok(false, `${mode}: ${e.message.slice(0, 200)}`); }
      await p.close(); }

    // ------------------------------------------------------------ Search & Destroy (on your own): the shop, the scoreboard, the end
    if (ONLY.includes('snd')) { const p = await page();
      try {
        await startGame(p, { place: 'shop', mode: 'snd' }); await sleep(2500);
        await p.evaluate(() => { const S = RS.director.snd; S.openPicker && S.openPicker(); });
        await sleep(800); await look(p, 'snd shop', { root: '#sd-pick' });
        await p.evaluate(() => { const S = RS.director.snd; S.closePicker && S.closePicker(); S.showBoard(true); });
        await sleep(600); await look(p, 'snd scoreboard', { root: '#sd-board', box: '#sd-board', buttons: false });
        await p.evaluate(() => { const S = RS.director.snd; S.showBoard(false); S.phase = 'over'; S.overMsg = { win: 'R', aw: [] }; S.showEnd(); });
        await sleep(900); await look(p, 'snd end', { root: '#sd-end' });
        errs(p, 'snd');
      } catch (e) { C.ok(false, `snd: ${e.message.slice(0, 200)}`); }
      await p.close(); }

    // ------------------------------------------------------------ a room (the developer test room: 3 fake players)
    if (ONLY.includes('room')) { host = await startRoomHost(); const p = await page({ warm: true });
      try {
        await p.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {} });
        await p.goto(`http://game.local/index.html?devmp=3&relay=${encodeURIComponent(host.url)}`, { timeout: 240000 });
        await p.waitForFunction(() => { const m = window.ronnieMP; return m && m.net && m.net.players.size === 3 && [...m.net.players.values()].every(q => q.ready); }, null, { timeout: 90000, polling: 500 });
        await p.evaluate(() => document.getElementById('room-go').click()); await sleep(500);
        await p.evaluate(() => { document.querySelector('.scene[data-id="pub"]').click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }); await sleep(600);
        await p.evaluate(() => { const f = document.querySelector('.flip[data-id="everyone"]'); f && f.click(); document.querySelector('.screen[data-s="mode"] .bigbtn').click(); }); await sleep(600);
        await p.evaluate(() => document.getElementById('go').click());
        await p.waitForFunction(() => { const st = document.getElementById('start'), inGame = window.RS && document.body.classList.contains('ready') && st && st.classList.contains('gone');
          if (inGame) { const bt = document.querySelector('#play-flat'); if (bt && bt.offsetParent) bt.click(); } return inGame && !RS.player.menuLock; }, null, { timeout: 240000, polling: 700 });
        await p.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 120000 }).catch(() => {}); await sleep(2500);
        // the warm-up (everyone in the map before the host's START)
        if (await p.evaluate(() => !!(document.getElementById('warm-bar') && document.getElementById('warm-bar').classList.contains('on')))) await look(p, 'warm-up', { root: '#warm-bar' });
        else C.ok(false, 'the warm-up bar never showed');
        // the READY card
        await p.evaluate(() => window.__rc.begin('everyone')); await sleep(700);
        await look(p, 'ready card', { root: '#rc-card', box: '#rc-card' });
        await p.evaluate(() => { const x = document.querySelector('#rc-card .rc-x'); x && x.click(); }); await sleep(400);
        // IMPOSTER
        await p.evaluate(() => RS.newGame('imposter'));
        await p.waitForFunction(() => window.RS && RS.director.imposter && !document.querySelector('#loadscreen.on'), null, { timeout: 120000, polling: 500 }); await sleep(3000);
        await p.evaluate(() => { const I = RS.director.imposter; I.hostDeal(); });
        await p.waitForFunction(() => document.querySelector('#imp-splash.on'), null, { timeout: 20000 }).catch(() => {});
        await p.evaluate(() => clearTimeout(RS.director.imposter.splashT)); await sleep(600);
        await look(p, 'imposter role', { root: '#imp-splash', box: '#imp-splash > div', buttons: false });
        await p.evaluate(() => { const I = RS.director.imposter; I.splash.classList.remove('on'); I.phase = 'play'; I.emergCD = 0; I.ask('imM', {}); });
        await p.waitForFunction(() => { const I = RS.director.imposter; return I.panel.open; }, null, { timeout: 20000 }).catch(() => {});
        await p.evaluate(() => { const I = RS.director.imposter; if (I.meeting) I.meeting.end = performance.now() / 1000 + 999; if (I.H) I.H.meetEnd = 1e12; }); await sleep(800);
        await look(p, 'imposter vote', { box: '#imp-panel canvas', canvas: '#imp-panel canvas', buttons: false });
        for (const side of ['imposter', 'faithful']) {
          await p.evaluate((side) => { const I = RS.director.imposter; I.replayDone = true; I.phase = 'play'; I.win({ side, why: side === 'imposter' ? 'THE IMPOSTERS OUTNUMBER THE FAITHFUL' : 'EVERY JOB IN THE PUB IS DONE' }); }, side); await sleep(900);
          await look(p, `imposter end ${side}`, { box: '#imp-panel canvas', canvas: '#imp-panel canvas', buttons: false });
        }
        await p.evaluate(() => RS.director.imposter.panel.close(true));
        // PROP HUNT
        await p.evaluate(() => RS.newGame('prophunt'));
        await p.waitForFunction(() => window.RS && RS.director.prophunt && !document.querySelector('#loadscreen.on') && !RS.player.menuLock, null, { timeout: 120000, polling: 500 }); await sleep(3000);
        await p.evaluate(() => { const H = RS.director.prophunt; H.doStart(); });
        await p.waitForFunction(() => document.querySelector('#ph-splash.on'), null, { timeout: 20000 }).catch(() => {});
        await p.evaluate(() => clearTimeout(RS.director.prophunt.splashT)); await sleep(600);
        await look(p, 'prophunt role', { root: '#ph-splash', box: '#ph-splash > div', buttons: false });
        await p.evaluate(() => { const H = RS.director.prophunt; H.splashEl.classList.remove('on'); const ids = [...H.players.keys()], tot = {}, rp = {}; ids.forEach((id, i) => { tot[id] = 40 - i * 10; rp[id] = i % 2 ? -5 : 15; });
          H.endsAt = performance.now() / 1000 + 999; H.panel.show(H.summaryScreen({ r: 1, of: 4, win: 'seekers', why: 'EVERY HIDER WAS FOUND', tot, rp, alive: [] }), { canClose: true }); }); await sleep(1500);
        await look(p, 'prophunt round', { box: '#imp-panel canvas', canvas: '#imp-panel canvas', buttons: false });
        await p.evaluate(() => { const H = RS.director.prophunt; H.panel.close(true); const ids = [...H.players.keys()], tot = {}; ids.forEach((id, i) => { tot[id] = 60 - i * 15; });
          H.gameOver({ tot, aw: [['\uE06A', 'SHARPSHOOTER', ids[0], '6 HITS'], ['\uE0A3', 'MASTER OF DISGUISE', ids[1], 'NEVER FOUND']] }); }); await sleep(2500);
        await look(p, 'prophunt end', { box: '#imp-panel canvas', canvas: '#imp-panel canvas', buttons: false });
        errs(p, 'room');
      } catch (e) { C.ok(false, `room: ${e.message.slice(0, 300)}`); }
      await p.close(); }
  } finally { await b.close(); if (host) await host.close(); }
  return C.fails;
}
