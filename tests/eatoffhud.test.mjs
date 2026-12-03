// THE EAT-OFF's HUD (js/eatoffhud.js) and THE END RECEIPT STAYING UP.
// hud: on an upright phone, a phone on its side and a computer: no top-left box, a 60-second countdown top centre that
// counts down, the food and calorie counters going up on eating with their pop (and the food's icon flying in), the
// last 10 seconds' red heartbeat, no text on text, nothing in the middle of an upright phone, off the corner's buttons;
// the Quest shows it on the wrist box instead. receipt: every timed mode's end (and a room guest's), the receipt is
// still in front of you 5 seconds later (it flashed up and went: a redraw placed it in world space while it was held on
// the camera). EO_ONLY=hud,quest,receipt  SIZES=portrait,landscape,pc  SHOTS=dir (start, mid, last 10s, end receipt)
import fs from 'fs';
import { launch, newPage, startGame, checker, sleep } from './lib/game.mjs';
const CHECK = fs.readFileSync(new URL('./lib/textcheck.js', import.meta.url), 'utf8'), SHOTS = process.env.SHOTS || '';
const ONLY = (process.env.EO_ONLY || 'hud,quest,receipt').split(','), SIZES = (process.env.SIZES || 'portrait,landscape,pc').split(',');
const VIEW = { portrait: { width: 390, height: 844, mobile: true }, landscape: { width: 844, height: 390, mobile: true }, pc: { width: 1280, height: 720 } };
// (in the page) the receipt: shown, held on the camera, its middle on the screen; the end screen's buttons up
const RC = () => { const D = RS.director, rc = D.receipt, cam = RS.player.camera; rc.updateMatrixWorld(true); const v = rc.getWorldPosition(new RS.THREE.Vector3()).project(cam), ov = document.getElementById('over');
  return { over: !!RS.G.over, vis: rc.visible, onCam: rc.parent === cam, x: +v.x.toFixed(2), y: +v.y.toFixed(2), z: +v.z.toFixed(2), btns: !!(ov && ov.checkVisibility()), ok: !!RS.G.over && rc.visible && rc.parent === cam && Math.abs(v.x) < 1 && Math.abs(v.y) < 1 && v.z > -1 && v.z < 1 && (!!(ov && ov.checkVisibility()) || D.mode === 'snd') }; };      // (S&D's buttons are its own match-end screen's: snd.test.mjs)
const shot = async (p, name) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await p.evaluate(() => RS.renderer.render(RS.scene, RS.player.camera)); await p.screenshot({ path: `${SHOTS}/${name}.png`, timeout: 90000 }).catch(e => console.log('  (no shot ' + name + ': ' + e.message.split('\n')[0] + ')')); };

export default async function () {
  const C = checker('eatoffhud'), b = await launch();
  try {
    if (ONLY.includes('hud')) for (const size of SIZES) { const p = await newPage(b, VIEW[size]);
      try {
        await startGame(p, { place: 'pub', mode: 'chonkoff' });
        await p.evaluate(CHECK);
        const s0 = await p.evaluate(() => { RS.renderer.setAnimationLoop(null); RS.sim(0.3, 1 / 30); const sec = document.getElementById('eo-sec'), hud = document.getElementById('eo-hud');
          return { t: RS.director.timeLeft, box: !!(RS.player.wrist && RS.player.wrist.visible), hud: !!(hud && hud.checkVisibility()), sec: sec && sec.textContent }; });
        C.ok(s0.t > 59 && s0.t <= 60, `${size}: the eat-off isn't 60 seconds: ${s0.t}`);
        C.ok(!s0.box, `${size}: the top-left Eat Meter box is still up in the eat-off`);
        C.ok(s0.hud, `${size}: no eat-off countdown (#eo-hud)`);
        await shot(p, `eatoff-${size}-start`);
        // a few bites and a whole food: the counters go up, with their pop and the flying icon
        const e = await p.evaluate(() => { const P = RS.player, G = RS.G; RS.sim(1.5, 1 / 30); const n = (id) => +document.querySelector(`#${id} b`).textContent.replace(/,/g, '');
          const sec0 = +document.getElementById('eo-sec').textContent;
          const food = () => RS.items.items.filter(x => !x.dead && !x.heldBy && !x.def.drink && !x.def.prop && !x.def.veg && !x.def.poop).sort((a, b) => a.pos.distanceTo(P.head) - b.pos.distanceTo(P.head))[0];
          let popped = false, flew = false;
          for (let i = 0; i < 12 && G.eaten < 2; i++) { const it = P.flatHolder.held || food(); if (!it) break; if (!P.flatHolder.held) P.flatGrab(it);
            for (let k = 0; k < 20; k++) { const was = G.eaten; P.flatEat(); RS.sim(1 / 30, 1 / 30); if (document.querySelector('#eo-kcal.pop')) popped = true; if (G.eaten > was && document.querySelector('.eo-fly')) flew = true; if (!P.flatHolder.held) break; } RS.sim(0.1, 1 / 30); }
          RS.sim(1, 1 / 30);
          return { items: n('eo-items'), kcal: n('eo-kcal'), eaten: G.eaten, popped, flew, itemsPop: !!document.querySelector('#eo-items.pop'), sec0, sec1: +document.getElementById('eo-sec').textContent, t: RS.director.timeLeft }; });
        console.log(`  ${size}: ${JSON.stringify(e)}`);
        C.ok(e.sec0 <= 59 && e.sec1 < e.sec0 && Math.abs(e.sec1 - Math.ceil(e.t)) <= 1, `${size}: the countdown isn't counting down: ${e.sec0} -> ${e.sec1} (${e.t})`);
        C.ok(e.items === e.eaten && e.items >= 1, `${size}: the food counter didn't go up: ${e.items} (eaten ${e.eaten})`);
        C.ok(e.kcal > 0 && e.popped && e.itemsPop, `${size}: the calorie counter didn't go up with a pop: ${e.kcal} pop ${e.popped}/${e.itemsPop}`);
        C.ok(e.flew, `${size}: no food icon flew into the counter`);
        const look = async (when) => {
          const probs = (await p.evaluate(() => window.__textCheck())).filter(o => o.kind === 'text on text' || o.kind === 'off the side of the screen');
          for (const o of probs) C.ok(false, `${size} ${when}: ${o.kind}: ${o.text} × ${o.by || ''}`);
          const r = await p.evaluate((portrait) => { const W = innerWidth, H = innerHeight, out = [], hits = [];
            const els = [...document.querySelectorAll('#eo-hud, #eo-hud *, #eo-call')].filter(el => el.checkVisibility && el.checkVisibility({ opacityProperty: true, visibilityProperty: true }));
            for (const el of els) { const q = el.getBoundingClientRect(); if (q.width < 2) continue;
              if (portrait && q.left < W * 0.7 && q.right > W * 0.3 && q.top < H * 0.7 && q.bottom > H * 0.3) out.push((el.id || el.className) + ' ' + [q.left, q.top, q.right, q.bottom].map(Math.round));
              for (const id of ['menu-btn', 'chat-btn', 'vc-bar', 'mp-chip']) { const o = document.getElementById(id), w = o && o.checkVisibility && o.checkVisibility() && o.getBoundingClientRect(); if (w && w.width > 2 && q.left < w.right && q.right > w.left && q.top < w.bottom && q.bottom > w.top) hits.push(el.id + ' on #' + id); } }
            return { mid: out.slice(0, 4), hits: [...new Set(hits)] }; }, size === 'portrait');
          C.ok(!r.mid.length, `${size} ${when}: the eat-off HUD is in the middle of the screen: ${r.mid.join(' | ')}`);
          C.ok(!r.hits.length, `${size} ${when}: the eat-off HUD sits on the corner's buttons: ${r.hits.join(' | ')}`); };
        await look('playing');
        await p.evaluate(() => { RS.director.timeLeft = 30.5; RS.sim(0.6, 1 / 30); }); await shot(p, `eatoff-${size}-mid`);
        const low = await p.evaluate(() => { RS.director.timeLeft = 8.4; RS.sim(0.5, 1 / 30); const c = document.getElementById('eo-clock'); return { low: c.classList.contains('low'), sec: document.getElementById('eo-sec').textContent }; });
        C.ok(low.low && low.sec === '8', `${size}: the last 10 seconds aren't red and beating: ${JSON.stringify(low)}`);
        await look('last 10s'); await shot(p, `eatoff-${size}-last10`);
        const end = await p.evaluate(async (RCs) => { const RC = eval(RCs); RS.director.timeLeft = 0.2; RS.sim(0.4, 1 / 30); const call = document.getElementById('eo-call').textContent;
          for (let i = 0; i < 10; i++) { await new Promise(r => setTimeout(r, 500)); RS.sim(0.5, 1 / 30); } return { call, ...RC() }; }, `(${RC})`);
        C.ok(end.call === 'TIME!', `${size}: no TIME! at the end: ${end.call}`);
        C.ok(end.ok, `${size}: the eat-off's receipt isn't up 5s after the end: ${JSON.stringify(end)}`);
        await shot(p, `eatoff-${size}-end5s`);
        C.ok(!p.errors.length, `${size} page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | '));
      } finally { await p.context().close(); } }

    // THE QUEST: no DOM HUD; the wrist box has the clock, the food and the calories
    if (ONLY.includes('quest')) { const p = await newPage(b, { width: 700, height: 500, xr: true });
      try {
        await p.goto('http://game.local/index.html?go=1&place=pub&mode=chonkoff');
        await p.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 180000 });
        await p.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 120000 }).catch(() => {});
        await p.evaluate(() => { RS.renderer.xr.setFramebufferScaleFactor(0.12); document.getElementById('enter-vr').click(); });
        await p.waitForFunction(() => RS.renderer.xr.isPresenting && RS.director.running, null, { timeout: 180000 });
        await sleep(1500);
        const q = await p.evaluate(() => { const x = RS.hudExtras(), hud = document.getElementById('eo-hud'); return { box: x && x.box, wrist: !!(RS.player.wrist && RS.player.wrist.visible), dom: !!(hud && hud.checkVisibility()) }; });
        console.log('  quest: ' + JSON.stringify(q));
        C.ok(q.box && +q.box.big <= 60 && +q.box.big > 0 && /SECONDS/.test(q.box.unit) && q.box.chips.some(c => /\uE000/.test(c.t)) && q.box.chips.some(c => /kcal/.test(c.t)), `quest: the wrist box hasn't the clock, food and calories: ${JSON.stringify(q.box)}`);
        C.ok(q.wrist && !q.dom, `quest: wrist ${q.wrist}, the phone's HUD showing ${q.dom}`);
        C.ok(!p.errors.length, 'quest page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
      } finally { await p.context().close(); } }

    // THE RECEIPT STAYS: every timed mode's end, on an upright phone, 5s after (a room guest's end too)
    if (ONLY.includes('receipt')) for (const [place, modes] of [['pub', ['chonkoff', 'chonkoff2', 'runpub1', 'boss', 'snd', 'guest']], ['shop', ['sweep']], ['garden', ['bbq']], ['restaurant', ['date']]]) {
      const p = await newPage(b, VIEW.portrait);
      try {
        await startGame(p, { place, mode: modes[0] === 'guest' ? 'chonkoff' : modes[0] });
        await p.evaluate(() => RS.renderer.setAnimationLoop(null));
        for (const mode of modes) {
          const r = await p.evaluate(async ([mode, RCs]) => { const RC = eval(RCs), D = RS.director;
            if (mode === 'guest') { RS.newGame('chonkoff'); RS.sim(1, 1 / 30); D.running = false; RS.mp.on_end({ t: 'end', lines: [['MODE', 'EAT-OFF'], ['EAT SCORE', 1], ['FOOD EATEN', 3]] }); }      // (a room guest: the host's 'end')
            else { if (RS.G.over || D.mode !== mode) RS.newGame(mode); RS.sim(2, 1 / 30);
              if (mode === 'chonkoff2') { D.end(); RS.sim(0.5, 1 / 30); RS.newGame('chonkoff2'); RS.sim(2, 1 / 30); }      // (player one's go, then player two's: the final receipt)
              RS.player.rig.position.x += 3; RS.player.rig.position.z += 3; RS.sim(0.1, 1 / 30);      // (you've walked about: the old bug's world-space receipt happened to land in view at some spawns)
              D.end(); }
            RS.sim(0.2, 1 / 30); const at0 = RC();
            for (let i = 0; i < 10; i++) { await new Promise(r => setTimeout(r, 500)); RS.sim(0.5, 1 / 30); }      // (5 seconds: the awards stamp on in that time, on the wall clock)
            return { at0, at5: RC() }; }, [mode, `(${RC})`]);
          console.log(`  receipt ${place}/${mode}: ${JSON.stringify(r.at5)}`);
          C.ok(r.at5.ok, `${place}/${mode}: the receipt isn't up 5s after the end (it was ${r.at0.ok ? '' : 'not '}at the end): ${JSON.stringify(r.at5)}`);
          if (mode === 'sweep' || mode === 'chonkoff') await shot(p, `receipt-${mode}-5s`);
        }
        C.ok(!p.errors.length, `${place} page errors: ` + [...new Set(p.errors)].slice(0, 3).join(' | '));
      } finally { await p.context().close(); } }
  } finally { await b.close(); }
  return C.fails;
}
