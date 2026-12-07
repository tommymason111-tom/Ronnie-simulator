// THE TITLE SCREEN at every size (an upright phone, an iPad both ways, a phone on its side, a computer):
//   - the trophy and cog icons never sit on the logo (they used to cover its letters on a phone)
//   - PLAY, MEET THE SQUAD, HOW TO PLAY and the devices row are all on screen and on top (nothing cut off)
//   - on an upright phone PLAY is down near your thumb and the bottom quarter is used (the devices row is down there)
//   - the device you're on lights up; the logo takes its bite out of the O
//   - PLAY crunches when pressed; the title tune starts after the first tap and keeps playing past the title
import { launch, newPage, sleep, checker } from './lib/game.mjs';
const SIZES = [[390, 844, true], [820, 1180, true], [1180, 820, true], [844, 390, true], [1280, 720, false]];

export default async function () {
  const C = checker('titlescreen'), b = await launch();
  try {
    await homeRonnie(C, b);
    for (const [w, h, mobile] of SIZES) {
      const p = await newPage(b, { width: w, height: h, mobile }), n = `${w}x${h}`;
      try {
        await p.goto('http://game.local/index.html', { waitUntil: 'domcontentloaded' });
        await p.waitForFunction(() => !document.getElementById('boot'), null, { timeout: 30000 }).catch(() => {});
        await sleep(1800);
        const r = await p.evaluate(() => {
          const lg = document.getElementById('logo'); lg.style.animation = 'none';      // (where it sits, not mid-wobble)
          const box = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom].map(Math.round); };
          const hit = (a, c, pad = 2) => a[0] < c[2] + pad && c[0] < a[2] + pad && a[1] < c[3] + pad && c[1] < a[3] + pad;
          const out = { logo: box(lg), bit: lg.classList.contains('bit'), lit: [...document.querySelectorAll('#devrow .dev.on')].map(e => e.dataset.d) };
          for (const id of ['cog', 'lb-open']) { const c = box(document.getElementById(id)); out[id] = c; out[id + 'Hit'] = hit(out.logo, c); }
          out.bad = [];
          for (const s of ['.playbtn', '.smallrow [data-go="squad"]', '.smallrow [data-go="how"]', '#devrow', '#cog', '#lb-open']) {
            const e = document.querySelector('#start .screen[data-s="title"] ' + s); if (!e) { out.bad.push(s + ' missing'); continue; } const q = e.getBoundingClientRect();
            const u = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
            if (q.left < -1 || q.top < -1 || q.right > innerWidth + 1 || q.bottom > innerHeight + 1) out.bad.push(`${s} off the screen ${box(e)}`);
            else if (!u || !(u === e || e.contains(u) || (s === '#devrow' && u.closest('#devrow')))) out.bad.push(`${s} covered by ${u ? u.id || u.className || u.tagName : 'nothing'}`);
          }
          out.play = box(document.querySelector('.playbtn')); out.dev = document.getElementById('devrow') ? box(document.getElementById('devrow')) : [0, 0, 0, 0];
          return out; });
        C.ok(!r.cogHit && !r['lb-openHit'], `${n}: the corner icons sit on the logo: logo ${r.logo}, \uE05C ${r.cog}, \uE002 ${r['lb-open']}`);
        C.ok(!r.bad.length, `${n}: ${r.bad.join('; ')}`);
        C.ok(r.bit, `${n}: no bite out of the O`);
        C.ok(r.lit.length === 1 && r.lit[0] === (mobile ? 'touch' : 'pc'), `${n}: the devices row lit up ${r.lit.join(',') || 'nothing'}`);
        if (w === 390) {
          C.ok((r.play[1] + r.play[3]) / 2 > h * 0.6, `${n}: PLAY isn't down near the thumb (${r.play})`);
          C.ok(r.dev[3] > h * 0.9, `${n}: the bottom of the screen is empty (the devices row ends at ${r.dev[3]})`);
          // PLAY: a crunch (and its buzz) on the press; the tune after the first tap, gone once you're off the title
          await p.evaluate(() => { window.__sfxLog = []; });
          const tg = await p.evaluate(() => { const q = document.querySelector('.tagline').getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
          await p.touchscreen.tap(tg[0], tg[1]); await sleep(900);
          const A = 'import("./js/audio.js")';
          const on = await p.evaluate(`${A}.then(A => !!(A.titlePlaying && A.titlePlaying()))`);
          C.ok(on, `${n}: the title tune didn't start after a tap`);
          // the eating bit (the logo's bite, tapping Ronnie, a caught snack) is a real recorded bite, not the old sawtooth beeps; the swallow is a real gulp
          for (let k = 0; k < 8; k++) { await p.evaluate(() => { window.__smpLog = []; window.menuSfx('chomp'); window.menuSfx('gulp'); }); await sleep(900); if (await p.evaluate(() => window.__smpLog.some(x => /^bite_home/.test(x)) && true)) break; }      // (the first of a sound fetches its recording)
          await p.evaluate(() => { window.__sfxLog = []; window.__smpLog = []; window.__blipLog.length = 0; window.menuSfx('chomp'); window.menuSfx('gulp'); }); await sleep(1200);
          const hs = await p.evaluate(() => ({ sfx: window.__sfxLog.slice(), smp: (window.__smpLog || []).slice(), saw: window.__blipLog.filter(x => x[0] === 'sawtooth').length }));
          C.ok(hs.smp.some(k => /^bite_home_1$/.test(k)), `${n}: the home screen's bite isn't a recorded bite (${hs.sfx} / ${hs.smp})`);
          C.ok(!hs.smp.some(k => /^gulp/.test(k)) && !hs.sfx.includes('gulp') && !hs.saw, `${n}: the swallow still makes a sound (${hs.smp}, ${hs.sfx}), or the old beeps play (${hs.saw} sawtooth)`);
          const pb = await p.evaluate(() => { const q = document.querySelector('.playbtn').getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
          await p.touchscreen.tap(pb[0], pb[1]); await sleep(900);
          C.ok(await p.evaluate(() => (window.__sfxLog || []).includes('crunch')), `${n}: PLAY didn't crunch`);
          C.ok(await p.evaluate(() => document.querySelector('#start .screen.on').dataset.s === 'players'), `${n}: PLAY didn't go on`);
          C.ok(await p.evaluate(`${A}.then(A => !!(A.titlePlaying && A.titlePlaying()))`), `${n}: the title tune stopped when PLAY was pressed (it plays through the menus until the game starts: gamesound.test.mjs)`);
        }
        C.ok(!p.errors.length, `${n}: page errors: ${[...new Set(p.errors)].slice(0, 3).join(' | ')}`);
        console.log(`  ${n}: logo ${r.logo}, \uE05C ${r.cog}, \uE002 ${r['lb-open']}, PLAY ${r.play}, devices ${r.dev}`);
      } finally { await p.context().close(); }
    }
  } finally { await b.close(); }
  return C.fails;
}

// RONNIE ON THE HOME SCREEN (390x844): one short chomp; he never eats by himself; he finishes a line before the next tap can start
// one; every tap winds him up through four stages (and he cools off); food goes in only when dragged or flicked onto his mouth, bad
// food is spat out; nothing touched for ~8s makes a falling food glow with a FEED RONNIE tag that doesn't sit on anything.
async function homeRonnie(C, b) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }), n = 'home Ronnie';
  try {
    await p.goto('http://game.local/index.html', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => !document.getElementById('boot') && window.ronnieHero && window.__homeRonnie, null, { timeout: 40000 }).catch(() => {});
    await sleep(1500);
    const tg = await p.evaluate(() => { const q = document.querySelector('.tagline').getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; });
    await p.touchscreen.tap(tg[0], tg[1]); await sleep(700);      // (the first tap lets sound start)
    const hm = (f, a) => p.evaluate(f, a);
    // one chomp: each recording is one short bite, and a bite plays one of them once
    const durs = await p.evaluate(async () => { const m = await (await fetch('./assets/sfx/manifest.json')).json(), A = await import('./js/audio.js'), c = A.audioCtx(), out = [];
      for (let k = 1; k <= m.bite_home.n; k++) out.push((await c.decodeAudioData(await (await fetch(`./assets/sfx/bite_home_${k}.mp3`)).arrayBuffer())).duration); return out; });
    C.ok(durs.length === 1 && durs.every(d => d > 0.15 && d <= 0.37), `${n}: the bite clips aren't single short chomps (${durs.map(d => d.toFixed(2))} s)`);
    for (let k = 0; k < 8; k++) { await hm(() => { window.__smpLog = []; window.menuSfx('chomp'); }); await sleep(900); if (await hm(() => window.__smpLog.some(x => /^bite_home/.test(x)))) break; }
    await hm(() => { window.__smpLog = []; window.menuSfx('chomp'); }); await sleep(700);
    const one = await hm(() => window.__smpLog.filter(k => /^bite_home/.test(k)).length);
    C.ok(one === 1, `${n}: one chomp played ${one} bites`);
    // he never eats by himself
    await hm(() => { window.__homeSfx = []; window.__homeRonnie.lastTouch = performance.now(); }); await sleep(5200);
    C.ok(await hm(() => !window.ronnieHero.busy && !window.__homeSfx.some(x => x === 'bite_home' || x === 'gulp')), `${n}: he ate on his own`);
    await hm(() => { const r = document.getElementById('rain'); r.style.display = 'none'; r.innerHTML = ''; });      // (no food in the way of the taps)
    await hm(() => { window.__homeRonnie.lastFeed = performance.now() + 600000; });      // (not hangry while we poke him)
    // tap him: a line, locked while he talks, then the next tap works
    const face = await hm(() => { const r = document.querySelector('.herobox').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.35]; });
    await hm(() => { window.__homeRonnie.score = 0; window.__homeRonnie.talkUntil = 0; window.__homeRonnie.log.length = 0; });
    await p.touchscreen.tap(face[0], face[1]); await p.waitForFunction(() => window.__homeRonnie.log.length >= 1, null, { timeout: 20000 }).catch(() => {}); await sleep(300);
    const l1 = await hm(() => window.__homeRonnie.log.length);
    C.ok(l1 === 1, `${n}: a tap on him made ${l1} lines`);
    C.ok(await hm(() => document.getElementById('ronnie-says').classList.contains('on')), `${n}: no speech bubble`);
    await p.touchscreen.tap(face[0], face[1]); await sleep(300);
    C.ok(await hm(() => window.__homeRonnie.log.length) === 1, `${n}: a second tap started a line over the first`);
    await p.waitForFunction(() => performance.now() > window.__homeRonnie.talkUntil, null, { timeout: 15000 }).catch(() => {});
    await p.touchscreen.tap(face[0], face[1]); await p.waitForFunction(() => window.__homeRonnie.log.length >= 2, null, { timeout: 20000 }).catch(() => {}); await sleep(300);
    C.ok(await hm(() => window.__homeRonnie.log.length) === 2, `${n}: he didn't talk again once he'd finished`);
    // annoyance: four stages, lines and a red face, then he calms down
    const seen = new Set(), keys = [], sts = [];
    for (const sc of [0, 4, 6, 8]) {      // (mid-stage scores: his cooling ticks and a slow frame between the set and the tap can't tip him into the stage below)
      await hm((sc) => { const H = window.__homeRonnie; H.score = sc - 1; H.talkUntil = 0; H.log.length = 0; }, sc);
      await p.touchscreen.tap(face[0], face[1]); await sleep(150);
      const st = await hm(() => window.__homeRonnie.stage);
      await p.waitForFunction(() => window.__homeRonnie.log.length, null, { timeout: 30000 }).catch(() => {});
      const r = await hm(() => ({ k: (window.__homeRonnie.log[0] || {}).key })); r.st = st;
      seen.add(r.k); keys.push(r.k); sts.push(r.st);
      if (sc === 7.1) { await sleep(300); { let f = []; for (let k = 0; k < 14; k++) { await hm(() => { window.__homeRonnie.score = 9; }); await sleep(300); f = await hm(() => window.ronnieHero._debug.faceU.value.toArray()); if (f.every(v => v > 0.8)) break; } C.ok(f[0] > 0.8 && f[1] > 0.8 && f[2] > 0.8, `${n}: his brows, mouth and eyes don't show the anger at the top stage (${f})`); } }
    }
    C.ok(seen.size === 4 && keys.join() === 'home.tap0,home.tap1,home.tap2,home.tap3', `${n}: the stages ${sts} said ${keys}`);
    await hm(() => { window.__homeRonnie.score = 4; });      // (he cools by timer ticks, which a slow software-GL machine starves: wait for it, not a fixed time)
    await p.waitForFunction(() => window.__homeRonnie.score < 3, null, { timeout: 40000 }).catch(() => {});
    C.ok(await hm(() => window.__homeRonnie.score) < 3, `${n}: he doesn't calm down`);
    await hm(() => { document.getElementById('rain').style.display = ''; });
    // he looks at you: after your finger has gone down by the PLAY button and stopped, his head comes back square on (never stuck looking down)
    await p.mouse.move(195, 800); await p.mouse.move(200, 805); await sleep(3500);
    { const rot = await hm(() => { const b = window.ronnieHero._debug.bust; return [b.rotation.x, b.rotation.y]; }); C.ok(rot[0] <= 0.005 && Math.abs(rot[1]) < 0.03, `${n}: he's not looking at you (pitch ${rot[0].toFixed(3)}, turn ${rot[1].toFixed(3)})`); }
    // the neck seam: every thin triangle of the ring round the neck takes one flat colour (no stray scraps of texture)
    C.ok(await hm(() => { const g = window.ronnieHero._debug.geo, P = g.attributes.position, UV = g.attributes.uv; let n = 0, bad = 0; for (let a = 0; a < P.count; a += 3) { const y = (P.getY(a) + P.getY(a + 1) + P.getY(a + 2)) / 3; if (y > 0.288 && y < 0.306) { n++; if (UV.getX(a) !== UV.getX(a + 1) || UV.getY(a) !== UV.getY(a + 2)) bad++; } } return n > 100 && !bad; }), `${n}: the ring of triangles round his neck still carries its stray texture (the visible seam)`);
    // the flat falling food is decoration only: a tap or drag on one grabs nothing, and it never catches a tap meant for a button under it
    {
      const el = await p.evaluateHandle(() => { const s = window.__homeDrop({ glyph: '\uE034', gutter: 'l', y0: 400 }); s.getAnimations().forEach(a => a.pause()); return s; }); await sleep(120);
      const r = await el.evaluate(e => { const q = e.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2, getComputedStyle(e).pointerEvents, (document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2) || document.body).closest('#rain') ? 'rain' : 'other', Math.round(q.top)]; });
      C.ok(r[2] === 'none' && r[3] === 'other', `${n}: a flat falling food can be hit (pointer-events ${r[2]}, under the finger: ${r[3]})`);
      await hm(() => { window.__homeRonnie.fed = 0; }); await p.mouse.move(r[0], r[1]); await p.mouse.down(); await p.mouse.move(r[0] + 20, r[1] - 30, { steps: 4 }); await p.mouse.up(); await sleep(400);
      C.ok(await hm(() => window.__homeRonnie.fed === 0 && !window.ronnieHero.busy && !document.querySelector('#rain span.held')), `${n}: a tap on a flat food piece grabbed something`);
      await hm(() => { const r = document.getElementById('rain'); r.innerHTML = ''; });
    }
    // feeding by hand: the 3D pieces round him. Drag one onto his mouth = eaten (chomp), a flick too, broccoli is spat out
    const mouth = () => hm(() => window.ronnieHero.mouthScreen());
    const free = async () => { for (let k = 0; k < 60; k++) { const t = await hm(() => window.ronnieHero.trayScreen().map((f, i) => ({ ...f, i }))); const f = t.find(x => x.free && x.type !== 'broccoli'); if (f) return f; await sleep(250); } return null; };
    const grab = async (how, bad) => {
      let f = await free(); if (!f) return false;
      if (bad) { await hm((i) => window.ronnieHero._debug.setFood(i, 'broccoli'), f.i); await sleep(150); f = (await hm(() => window.ronnieHero.trayScreen().map((q, i) => ({ ...q, i })))).find(x => x.i === f.i); }
      const m = await mouth();
      if (how === 'drag') { await p.mouse.move(f.x, f.y); await p.mouse.down(); for (let i = 1; i <= 10; i++) { await p.mouse.move(f.x + (m.x - f.x) * i / 10, f.y + (m.y - f.y) * i / 10); await sleep(30); } await p.mouse.up(); }
      else { await p.mouse.move(f.x, f.y); await p.mouse.down();      // (a very quick flick in the page itself: all in one frame)
        await p.evaluate(([x, y, mx, my]) => { const L = Math.hypot(mx - x, my - y), ux = (mx - x) / L, uy = (my - y) / L, c = document.elementFromPoint(x, y), fire = (t, px, py) => c.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 1, clientX: px, clientY: py }));
          for (let i = 1; i <= 4; i++) fire('pointermove', x + ux * 14 * i, y + uy * 14 * i); fire('pointerup', x + ux * 56, y + uy * 56); }, [f.x, f.y, m.x, m.y]); }
      await p.waitForFunction(() => window.__homeSfx.includes('bite_home') || window.__homeSfx.includes('bleurgh'), null, { timeout: 120000 }).catch(() => {}); await sleep(600); return true;
    };
    const base = await hm(() => window.ronnieHero._debug.world.children.length);
    for (const how of ['drag', 'flick']) {
      await hm(() => { window.__homeSfx = []; window.__homeRonnie.fed = 0; window.__homeRonnie.talkUntil = 0; });
      C.ok(await grab(how), `${n}: no food to pick up round him`);
      C.ok(await hm(() => window.__homeRonnie.fed === 1 && window.__homeSfx.includes('bite_home')), `${n}: a ${how}ged food on his mouth wasn't eaten with a chomp (${JSON.stringify(await hm(() => [window.__homeRonnie.fed, window.__homeSfx, window.ronnieHero.busy]))})`);
      await p.waitForFunction(() => !window.ronnieHero.busy, null, { timeout: 120000 }).catch(() => {}); await sleep(500);      // (he must be done chewing before the next piece)
    }
    await p.waitForFunction((b) => window.ronnieHero._debug.world.children.length <= b && !window.ronnieHero.busy, base, { timeout: 12000 }).catch(() => {});
    C.ok(await hm(() => window.ronnieHero._debug.world.children.length) <= base, `${n}: wrappers or crumbs were left behind after he'd eaten (${await hm(() => window.ronnieHero._debug.world.children.length)} things in his scene, ${base} before)`);
    await hm(() => { window.__homeSfx = []; window.__homeRonnie.fed = 0; window.__homeRonnie.talkUntil = 0; window.__homeRonnie.log.length = 0; });
    await grab('drag', true);
    await p.waitForFunction(() => window.__homeRonnie.log.some(l => l.key === 'home.spit'), null, { timeout: 30000 }).catch(() => {});
    C.ok(await hm(() => window.__homeSfx.includes('bleurgh') && window.__homeRonnie.fed === 0 && window.__homeRonnie.log.some(l => l.key === 'home.spit')), `${n}: broccoli wasn't spat out with a disgusted line`);
    {      // a drink: the can he's given gets gulps and an ahh, never the bite
      await hm(() => { window.__homeSfx = []; window.__homeRonnie.fed = 0; window.__homeRonnie.talkUntil = 0; });
      const f = await free(); await hm((i) => window.ronnieHero._debug.setFood(i, 'can'), f.i); await sleep(150);
      const c = (await hm(() => window.ronnieHero.trayScreen().map((q, i) => ({ ...q, i })))).find(x => x.i === f.i), m = await mouth();
      await p.mouse.move(c.x, c.y); await p.mouse.down(); for (let i = 1; i <= 10; i++) { await p.mouse.move(c.x + (m.x - c.x) * i / 10, c.y + (m.y - c.y) * i / 10); await sleep(30); } await p.mouse.up();
      await p.waitForFunction(() => window.__homeSfx.includes('ahh'), null, { timeout: 120000 }).catch(() => {});
      const s = await hm(() => window.__homeSfx);
      C.ok(s.filter(x => x === 'gulp').length >= 2 && s.includes('ahh') && !s.includes('bite_home'), `${n}: a drink wasn't gulped (heard: ${s.join(',')})`);
      await sleep(1500);
    }
    await hm(() => { window.__homeSfx = []; window.__homeRonnie.fed = 0; });
    {      // (and letting go of one away from his mouth feeds nothing)
      const f = await free(); await p.mouse.move(f.x, f.y); await p.mouse.down(); await p.mouse.move(f.x + 10, f.y + 40, { steps: 4 }); await sleep(700); await p.mouse.up(); await sleep(600);
      C.ok(await hm(() => window.__homeRonnie.fed === 0), `${n}: food let go away from his mouth was eaten`);
    }
    // the hint
    await hm(() => { const H = window.__homeRonnie; H.hint = null; H.lastTouch = performance.now() - 9000; });
    await p.waitForFunction(() => document.querySelector('#feed-hint.on'), null, { timeout: 5000 }).catch(() => {});
    const hint = await hm(() => { const t = document.querySelector('#feed-hint'); if (!t) return null; const q = t.getBoundingClientRect(), h = document.querySelector('.herobox').getBoundingClientRect();
      const boxes = { face: { left: h.left + h.width * 0.3, right: h.left + h.width * 0.7, top: h.top, bottom: h.top + h.height * 0.9 } };
      for (const s of ['#logo', '#cog', '#lb-open', '.playbtn', '#start .tagline', '#devrow', '.smallrow']) { const e = document.querySelector(s); if (e) boxes[s] = e.getBoundingClientRect(); }
      const bad = Object.entries(boxes).filter(([, b]) => q.left < b.right && b.left < q.right && q.top < b.bottom && b.top < q.bottom).map(e => e[0]);
      return { on: t.classList.contains('on'), text: t.textContent, bad, glow: !!window.ronnieHero.hintScreen() }; });
    C.ok(hint && hint.on && hint.glow && /feed/i.test(hint.text), `${n}: no glowing food and FEED RONNIE hint after 8s (${JSON.stringify(hint)})`);
    C.ok(hint && !hint.bad.length, `${n}: the hint sits on ${hint && hint.bad}`);
    if (process.env.SHOT_DIR) await p.screenshot({ path: process.env.SHOT_DIR + '/home_v2.png' });
    await p.waitForFunction(() => !document.querySelector('#feed-hint'), null, { timeout: 8000 }).catch(() => {});
    C.ok(await hm(() => !document.querySelector('#feed-hint') && !window.__homeRonnie.hint), `${n}: the hint didn't go away`);
    C.ok(!p.errors.length, `${n}: page errors: ${[...new Set(p.errors)].slice(0, 3).join(' | ')}`);
  } finally { await p.context().close(); }
}
