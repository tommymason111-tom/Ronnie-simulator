// IS THERE ANYTHING TO HEAR IN A MATCH? (the owner, 2026-12-26: "There is no sound in either the 5 a side or rocket league mode".) On an upright phone with an iPhone's rules for sound
// (tests/gamesound.test.mjs), from the menus with real taps: what comes out of the speakers is measured, not what was asked for. MS= picks (fives, salad, pub).
import { launch, newPage, sleep, checker } from './lib/game.mjs'; import { soloMenus } from './lib/memsweep.mjs';
const IOS = () => {
  const AC = window.AudioContext; let tap = 0, active = false; window.__acs = [];
  for (const t of ['touchend', 'pointerup', 'click', 'keydown', 'mouseup']) window.addEventListener(t, (e) => { if (!e.isTrusted) return; tap++; active = true; setTimeout(() => tap--, 0); }, { capture: true });
  const UA = { get hasBeenActive() { return active; }, get isActive() { return tap > 0; } };      // (headless Chromium says the page was tapped before it was)
  Object.defineProperty(Navigator.prototype, 'userActivation', { configurable: true, get: () => UA });
  const resume0 = AC.prototype.resume;
  AC.prototype.resume = function () { if (!tap && !this.__ok) return new Promise(() => {}); this.__ok = true; delete this.state; return resume0.call(this); };      // (no tap, never started: it waits for ever)
  class IOSAC extends AC { constructor(...a) { super(...a); this.__starts = 0; this.__id = window.__acs.push(this); if (tap) this.__ok = true; else this.suspend(); } }
  window.AudioContext = window.webkitAudioContext = IOSAC;
  for (const N of [AudioScheduledSourceNode, AudioBufferSourceNode]) { const st = N.prototype.start; N.prototype.start = function (...a) { if (this.context.__id) this.context.__starts++; return st.apply(this, a); }; }      // (a recording's source has its own start)
};

// (what goes to the speakers, listened in on: the loudest of each tenth of a second)
const EAR = () => { const c0 = AudioNode.prototype.connect; window.__ears = []; AudioNode.prototype.connect = function (d, ...a) { if (d === this.context.destination && !this.__ear) { const an = this.__ear = this.context.createAnalyser(); an.fftSize = 2048; c0.call(this, an); window.__ears.push(an); } return c0.call(this, d, ...a); }; };
const WHERE = { fives: ['cage', 'fives'], salad: ['bowl', 'salad'], pub: ['pub', 'roam'] };
export default async function () {
  const C = checker('matchsound');
  for (const k of (process.env.MS || 'fives,salad').split(',')) { const b = await launch();
    try { const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(IOS); await p.addInitScript(EAR); await p.addInitScript(() => sessionStorage.setItem('rs_dev', '1'));
      await p.goto('http://game.local/index.html', { timeout: 240000 }); await p.waitForFunction(() => !!document.querySelector('.playbtn'), null, { timeout: 60000 }); await sleep(1500); await p.touchscreen.tap(195, 300); await sleep(800);
      const listen = (s) => p.evaluate(async (s) => { const M = await import('./js/audio.js'), L = [], b = new Float32Array(2048); for (let i = 0; i < s * 10; i++) { let m = 0; for (const an of window.__ears) { an.getFloatTimeDomainData(b); for (const v of b) m = Math.max(m, Math.abs(v)); } L.push(m); await new Promise(r => { const c = new MessageChannel(); const t0 = performance.now(); const go = () => performance.now() - t0 > 100 ? r() : c.port2.postMessage(0); c.port1.onmessage = go; go(); }); }
        const c = M.audioCtx(), g = M.mixGains(); return { avg: +(L.reduce((a, x) => a + x, 0) / L.length).toFixed(4), top: +Math.max(...L).toFixed(3), quiet: L.filter(x => x < 0.002).length / L.length, state: c && c.state, st: M.soundState(), hush: M.hushed(), g }; }, s);
      if (k !== 'pub') { const bad = await p.evaluate(async () => { const F = await import('./js/fives/sound.js'), L = await import('./js/salad/sound.js'), o = []; for (const [w, T] of [['Kick About ', F.MAKE], ['salad ', L.MAKE], ['horn ', L.HORNS]]) for (const n in T) { const d = T[n](); let c = 0; for (const v of d) if (!(Math.abs(v) < 9)) c++; if (c || !d.length) o.push(w + n + ': ' + c + ' of ' + d.length); } return o; }); C.ok(!bad.length, 'a sound made with samples that aren\'t numbers (one of them silences the whole game): ' + bad.join(', ')); }
      const menu = await listen(2); console.log(`  ${k} the menus`, JSON.stringify(menu));
      await soloMenus(p, ...WHERE[k]); await p.touchscreen.tap(195, 400).catch(() => {});
      if (k !== 'pub') { await p.waitForFunction(() => RS.director.fives && ['pick', 'garage'].includes(RS.director.fives.state), null, { timeout: 60000 }); await sleep(3000); console.log(`  ${k} before the match`, JSON.stringify(await listen(2)));
        if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + k + '.png' });
        const btns = () => p.evaluate(() => [...document.querySelectorAll('button')].filter(x => x.offsetParent).map(x => { const r = x.getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2), x.textContent.trim().slice(0, 24)]; }).filter(x => x[2] && x[1] > 0 && x[1] < 844));
        for (let i = 0; i < 40; i++) { const s = await p.evaluate(() => { const f = RS.director.fives; return [f.state, f.match && f.match.phase]; }); if (s[0] === 'match' && s[1] === 'play') break; const B = await btns(), go = B.find(x => /^(kick off|kick-off|next|start|play|go|ready|drive|let)/i.test(x[2])) || (await p.evaluate(() => { const e = document.querySelector('#fv .mo.sel, #fv .at.sel'); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2), 'the lit one']; }));      // (ROCKET LEAGUE's menu, a page at a time: whichever's lit on WHICH GAME? and WHERE?, then DRIVE)
          if (i % 8 === 0) console.log('  ', JSON.stringify(s), JSON.stringify(B).slice(0, 300)); if (go) await p.touchscreen.tap(go[0], go[1]); await sleep(1000); } }
      if (k !== 'pub') { const on = await p.evaluate(() => { const f = RS.director.fives; return f.state + ' ' + (f.match ? f.match.phase : ''); }); C.ok(/^match play/.test(on), `${k}: never got into a match: ${on}`); }
      const m = await listen(8); console.log(`  ${k} playing`, JSON.stringify(m)); console.log('   ', JSON.stringify(await p.evaluate(() => { const f = RS.director.fives; return f ? { state: f.state, left: f.snd && f.snd.left ? f.snd.left() : null, ph: f.match && f.match.phase } : {}; })));
      C.ok(m.state === 'running' && m.top > 0.02 && m.quiet < 0.5, `${k}: hardly anything to hear in the match: ${JSON.stringify(m)}`); C.ok(!p.errors.length, k + ': ' + p.errors.slice(0, 3).join(' | '));
    } finally { await b.close(); } }
  return C.fails;
}
