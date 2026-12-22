// THE SOUND STAYS CLEAN IN A LONG, HEAVY FIGHT (the owner's iPad, 2026-12-22: in Search & Destroy "the sound was very
// jittery and started going muffled and destroyed", effects and voices alike). What the sound thread is asked to do, seen
// from the page (every node joined up to the speakers, every automation event) and what comes out (a tap on the way to
// the speakers):
//   - engine: the sound engine by itself (js/audio.js, no game), 20 people firing round you for FIGHT seconds while you
//     run and turn: the nodes plugged in at once stay under a limit, no value's list of automation events grows, standing
//     still writes none, your own shots always play, nothing comes out over full scale (a hard clip: that's the crackle),
//     everything's unplugged once it's over, and one quiet sound comes out exactly as loud as it always did
//   - muffle: setMuffle(0) really opens the filter again, straight away, after repeated ones and on a rebuilt context
//   - behind: a sound clock running slow (the phone can't keep up): fewer effects at once for a while, and said once to the
//     crash log, not counted as a crash; one keeping time never is
//   - snd: in the game: badly hurt is muffled but eases off; healed, out of the round, a new round: all clear; bang after
//     bang doesn't keep you deaf
// SOUNDLOAD_ONLY=engine,muffle,behind,snd  FIGHT=30
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
const ONLY = (process.env.SOUNDLOAD_ONLY || 'engine,muffle,behind,snd').split(','), FIGHT = +(process.env.FIGHT || 30);

// (before the page's own scripts) the graph and the events, counted
const WATCH = () => {
  const AC = window.AudioContext, B = window.BaseAudioContext.prototype, W = window.__W = { up: new Map(), ctx: null, last: null, writes: 0, worst: 0, worstOf: '' }, rt = (c) => c instanceof AC;
  for (const k of ['createGain', 'createPanner', 'createBiquadFilter', 'createOscillator', 'createBufferSource', 'createDynamicsCompressor', 'createWaveShaper']) { const f = B[k]; B[k] = function (...a) { const n = f.apply(this, a); n.__k = k.slice(6); return n; }; }
  const con = AudioNode.prototype.connect, dis = AudioNode.prototype.disconnect; W.con = con;
  AudioNode.prototype.connect = function (d, ...a) { if (rt(this.context) && d instanceof AudioNode) { if (!W.up.has(d)) W.up.set(d, new Set()); W.up.get(d).add(this); (this.__d = this.__d || new Set()).add(d); if (d === this.context.destination) W.last = this; } return con.call(this, d, ...a); };
  AudioNode.prototype.disconnect = function (...a) { for (const d of a[0] ? [a[0]] : this.__d || []) { const s = W.up.get(d); s && s.delete(this); } return dis.apply(this, a); };
  for (const N of [AudioScheduledSourceNode, AudioBufferSourceNode]) { const st = N.prototype.start; N.prototype.start = function (...a) { if (!this.__s) { this.__s = 1; W.starts = (W.starts || 0) + 1; this.addEventListener('ended', () => { for (const d of this.__d || []) { const s = W.up.get(d); s && s.delete(this); } }); } return st.apply(this, a); }; }
  // (how many a value's been given since they were last cancelled)
  for (const k of ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'setTargetAtTime', 'cancelScheduledValues']) { const f = AudioParam.prototype[k]; AudioParam.prototype[k] = function (...a) { this.__n = k === 'cancelScheduledValues' ? 0 : (this.__n || 0) + 1; W.writes++; if (this.__n > W.worst) W.worst = this.__n; return f.apply(this, a); }; }
  window.AudioContext = window.webkitAudioContext = class extends AC { constructor(...a) { super(...a); W.ctx = this; } };
  W.all = () => { const seen = new Set(), q = W.ctx ? [W.ctx.destination] : []; while (q.length) for (const n of W.up.get(q.pop()) || []) if (!seen.has(n)) { seen.add(n); q.push(n); } return seen; };
  W.filter = () => { const q = [W.last], seen = new Set(); while (q.length) { const n = q.shift(); if (n.__k === 'BiquadFilter') return n; for (const m of W.up.get(n) || []) if (!seen.has(m)) { seen.add(m); q.push(m); } } return null; };      // (the nearest one to the speakers: the muffle)
  // (what goes to the speakers: windows of 0.7 s, looked at twice as often as that, each side by itself)
  W.tap = () => { const c = W.ctx, sp = c.createChannelSplitter(2), an = [0, 1].map(k => { const a = c.createAnalyser(); a.fftSize = 32768; con.call(sp, a, k); return a; }), buf = new Float32Array(32768); con.call(W.last, sp); let s = { pk: 0, over: 0, n: 0 };
    const scan = () => { for (const a of an) { a.getFloatTimeDomainData(buf); for (const v of buf) { const x = Math.abs(v); if (x > s.pk) s.pk = x; if (x > 1) s.over++; } s.n += buf.length; } };
    setInterval(scan, 340); W.read = () => { scan(); const r = s; s = { pk: 0, over: 0, n: 0 }; return r; }; };
};
// the sound engine on an otherwise empty page
async function bare(b) {
  const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(WATCH);
  await p.route('http://game.local/__sound', r => r.fulfill({ body: '<!doctype html><script src="/js/crash.js"></script><body>sound</body>', contentType: 'text/html' }));
  await p.goto('http://game.local/__sound'); await p.evaluate(async () => { window.A = await import('./js/audio.js'); }); await p.touchscreen.tap(100, 100);
  await p.evaluate(async () => { A.initAudio(); await A.audioCtx().resume(); }); return p;
}

export default async function () {
  const C = checker('soundload'), b = await launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    if (ONLY.includes('engine')) {
      const p = await bare(b);
      const r = await p.evaluate(async (FIGHT) => {
        const zz = (ms) => new Promise(r => setTimeout(r, ms)), GUNS = [['sd_rifle', 0.12], ['sd_smg', 0.075], ['sd_lmg', 0.09], ['sd_pistol', 0.2], ['sd_shotgun', 0.7], ['sd_dmr', 0.3], ['sd_sniper', 1.3], ['sd_mpistol', 0.09]];
        A.loadSfx('guns'); for (let i = 0; i < 300 && !['sd_rifle', 'sd_smg_far', 'sd_heartbeat', 'step_wood', 'sd_boom'].every(A.sfxReady); i++) await zz(100);
        await __W.tap(); await zz(300);
        // one quiet sound (a soft hum), as loud as it comes out of the old limiter by itself
        const c = __W.ctx, hum = async () => { const { out } = A.fxOut(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 330; g.gain.value = 0.1; o.connect(g); g.connect(out); o.start(); await zz(300); await __W.read(); await zz(900); __W.read(); await zz(700); const q = await __W.read(); o.stop(); g.disconnect(); return q.pk; };
        const oc = new OfflineAudioContext(2, 48000, 48000), oo = oc.createOscillator(), og = oc.createGain(), ok = oc.createDynamicsCompressor(); oo.frequency.value = 330; og.gain.value = 0.08; ok.threshold.value = -12; ok.ratio.value = 6; oo.connect(og); og.connect(ok); ok.connect(oc.destination); oo.start();
        const od = (await oc.startRendering()).getChannelData(0); let ref = 0; for (let i = 24000; i < 48000; i++) ref = Math.max(ref, Math.abs(od[i])); const quiet = await hum() / ref;
        const idle = __W.all().size, me = { x: 0, y: 1.6, z: 0 }, fwd = { x: 0, y: 0, z: -1 }, upv = { x: 0, y: 1, z: 0 }, folk = Array.from({ length: 19 }, (_, i) => ({ g: GUNS[i % GUNS.length], a: i * 1.7, d: 3 + (i * 7) % 24, next: 0, step: i * 0.1 }));
        let most = 0, own = 0, ownPlayed = 0, asked = 0, played = 0, nextMe = 0, imp = 0, t0 = performance.now(), beep = 0, beeps = 0, beepsPlayed = 0, hand = 0, inHand = 0, inHandPlayed = 0; __W.worst = 0; __W.writes = 0; await __W.read();
        while (performance.now() - t0 < FIGHT * 1000) { const t = (performance.now() - t0) / 1000;
          me.x = Math.sin(t) * 3; me.z = Math.cos(t * 0.7) * 3; fwd.x = Math.sin(t * 2); fwd.z = -Math.cos(t * 2); A.setListener(me, fwd, upv);
          for (const f of folk) { const at = { x: Math.cos(f.a + t * 0.1) * f.d, y: 1.4, z: Math.sin(f.a + t * 0.1) * f.d };
            if (t >= f.next) { f.next = t + f.g[1]; asked++; if (A.sfx(f.g[0], at, 0.8, f.g[0] + '_far', { vv: 0.2, lp: f.d < 8 ? 0 : 16000 / (1 + (f.d - 8) / 7), choke: 'p' + f.a })) played++; }
            if (t >= f.step) { f.step = t + 0.35; A.sfx('sd_step', at, 0.6, 'step_wood'); } }
          if (t >= nextMe) { nextMe = t + 0.1; own++; if (A.sfx('sd_rifle', null, 0.85, null, { vv: 0.18, choke: 'me' })) ownPlayed++; }
          if (t >= hand) { hand = t + 0.3; inHand++; if (A.sfx('sd_dry_beans', { x: me.x + 0.15, y: 1.5, z: me.z + 0.1 }, 0.1)) inHandPlayed++; }      // (something quiet at your mouth or in your hand: a bite)
          if (t >= imp) { imp = t + 0.05; A.sfx('sd_impact', { x: 3, y: 1, z: t % 9 }, 0.45); A.sfx('hit_metal', { x: 2, y: 1, z: t % 7 }, 0.6); A.sfx('smash', { x: 6, y: 1, z: t % 7 }, 0.6); }
          if (t >= beep) { beep = t + 1; beeps++; if (A.sfx('sd_beep', { x: 20, y: 0, z: 9 }, 0.8)) beepsPlayed++; A.sfx('sd_eggboom', { x: 4, y: 0, z: 1 }, 1); }
          most = Math.max(most, __W.all().size); await zz(12); }
        const out = await __W.read(), worst = __W.worst; await zz(3500); const after = __W.all().size;
        __W.writes = 0; for (let i = 0; i < 100; i++) A.setListener(me, fwd, upv); const still = __W.writes;
        return { quiet: +quiet.toFixed(3), idle, most, after, worst, still, own, ownPlayed, inHand, inHandPlayed, beeps, beepsPlayed, asked, played, pk: +out.pk.toFixed(3), over: out.over, overPct: +(out.over / out.n * 100).toFixed(3) }; }, FIGHT);
      console.log('  soundload engine:', JSON.stringify(r));
      C.ok(Math.abs(r.quiet - 1) < 0.03, `a quiet sound comes out ${r.quiet}x as loud as it used to`);
      C.ok(r.most <= r.idle + 230, `${r.most} nodes plugged in at once in a heavy fight (${r.idle} with nothing playing): an iPad's sound thread can't keep up`);      // (the limit, MAX_NODES 200, and 30 for the ones fading out; live had 525)
      C.ok(r.worst <= 12, `${r.worst} automation events written to one value and never cleared (the browser has to do it, as sounds play)`);
      C.ok(r.still === 0, `${r.still} automation events written in 100 frames of standing still`);
      C.ok(r.ownPlayed >= r.own * 0.97, `your own shots went missing: ${r.ownPlayed} of ${r.own} played`);
      C.ok(r.inHandPlayed === r.inHand, `what's at your own mouth or in your hand went missing: ${r.inHandPlayed} of ${r.inHand} played`);
      C.ok(r.beepsPlayed === r.beeps, `the bomb's beep went missing: ${r.beepsPlayed} of ${r.beeps} played`);
      C.ok(r.overPct < 0.01, `the speakers were driven over full scale (peak ${r.pk}, ${r.overPct}% of samples): it crackles`);
      C.ok(r.after <= r.idle + 2, `${r.after} nodes still plugged in after everything finished (${r.idle} before)`);
      C.ok(!p.errors.length, 'engine: page errors: ' + p.errors.slice(0, 3).join(' | ')); await p.context().close();
    }
    if (ONLY.includes('muffle')) {
      const p = await bare(b);
      const r = await p.evaluate(async () => { const zz = (ms) => new Promise(r => setTimeout(r, ms)), hz = () => Math.round(__W.filter().frequency.value), o = {};
        o.start = hz(); A.setMuffle(0.8); await zz(600); o.on = hz(); A.setMuffle(0); await zz(600); o.off = hz();
        for (let i = 0; i < 25; i++) { A.setMuffle(i % 2 ? 0 : 0.9); await zz(20); } A.setMuffle(0); await zz(600); o.many = hz(); o.events = __W.filter().frequency.__n;
        A.setMuffle(0.7); await zz(400); await A.audioCtx().close(); for (let i = 0; i < 120 && A.audioCtx().state === 'closed'; i++) await zz(100); await A.audioCtx().resume(); await zz(500); o.rebuilt = hz(); A.setMuffle(0); await zz(600); o.rebuiltOff = hz(); return o; });
      console.log('  soundload muffle:', JSON.stringify(r));
      C.ok(r.start > 19000 && r.on < 2000, `the muffle: ${r.start} Hz to ${r.on} Hz`);
      C.ok(r.off > 19500 && r.many > 19500 && r.rebuiltOff > 19500, `the sound stayed muffled after setMuffle(0): ${JSON.stringify(r)}`);
      C.ok(r.events <= 2, `the muffle's filter keeps ${r.events} events`);
      C.ok(r.rebuilt < 2500, `a new sound context forgot you were muffled (${r.rebuilt} Hz)`);
      C.ok(!p.errors.length, 'muffle: page errors: ' + p.errors.slice(0, 3).join(' | ')); await p.context().close();
    }
    if (ONLY.includes('behind')) {
      const p = await bare(b);
      const r = await p.evaluate(async () => { const zz = (ms) => new Promise(r => setTimeout(r, ms)), c = A.audioCtx(), o = {}, L = () => A.soundLoad && A.soundLoad(); if (!L()) return null;
        await zz(5500); o.ok = L().slow; o.max = L().max; const g = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'currentTime').get, t0 = g.call(c);
        Object.defineProperty(c, 'currentTime', { configurable: true, get() { return t0 + (g.call(c) - t0) * 0.85; } }); await zz(9500); o.slow = L().slow; o.behind = L().behind; o.maxSlow = L().max; delete c.currentTime; return o; });
      await sleep(500); const notes = p.crashes.filter(x => /sound fell behind/.test(x.m)); console.log('  soundload behind:', JSON.stringify(r), JSON.stringify(notes));
      C.ok(r && r.ok === 0 && r.max === 28, `a sound clock keeping time was taken for one falling behind: ${JSON.stringify(r)}`);
      C.ok(r && r.slow >= 3 && Math.abs(r.behind - 15) < 5 && r.maxSlow < 28, `a sound clock 15% slow wasn't noticed: ${JSON.stringify(r)}`);
      C.ok(notes.length === 1 && notes[0].f === 0, `the crash log was told ${notes.length} times (f ${notes[0] && notes[0].f})`);
      await p.context().close();
    }
    if (ONLY.includes('snd')) {
      const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.addInitScript(WATCH); await startGame(p, { place: 'garden', mode: 'snd' });
      const r = await p.evaluate(async () => { const M = await import('./js/audio.js'); M.initAudio(); RS.renderer.setAnimationLoop(null); const s = RS.director.snd, o = {}, V = RS.player.head; s.startT = 0;
        const step = (t, f) => { for (let i = 0; i < t * 30; i++) { f && f(); RS.sim(1 / 30); } }, k = () => +(s.muffK || 0).toFixed(2), live = () => { for (let i = 0; i < 900 && s.phase !== 'buy'; i++) RS.sim(1 / 30); s.closePicker(); s.H.ends = s.clock; for (let i = 0; i < 60 && s.phase !== 'live'; i++) RS.sim(1 / 30); for (const [id, B] of s.bots) { B.x = 900; B.z = 900; } };
        const me = () => s.mine(), hold = (hp) => () => { me().hp = hp; };
        s.botFire = () => {}; live(); o.phase = s.phase; step(0.2, hold(100)); o.well = k();
        step(0.3, hold(10)); o.hurt = k(); step(10, hold(10)); o.later = k(); step(0.3, hold(100)); o.healed = k();
        step(0.3, hold(10)); me().alive = false; step(0.2); o.dead = k(); me().alive = true;
        const bang = () => s.blastFx(V.clone().add({ x: 0.6, y: -1, z: 0 }), 'nade'); step(0.1, hold(100)); bang(); step(0.1, hold(100)); o.bang = k(); let on = 0, n = 0; for (let i = 0; i < 12; i++) { bang(); step(1, () => { hold(100)(); n++; if (k() > 0.25) on++; }); } o.bangs = +(on / n).toFixed(2); step(5, hold(100)); o.after = k(); return o; });
      console.log('  soundload snd:', JSON.stringify(r));
      C.ok(r.phase === 'live' && r.well === 0, `not a live round, or muffled from the start: ${JSON.stringify(r)}`);
      C.ok(r.hurt > 0.4 && r.later < 0.3, `badly hurt: muffled ${r.hurt}, still ${r.later} ten seconds on`);
      C.ok(r.healed === 0 && r.dead === 0 && r.after === 0, `the muffle stayed on (healed, out, or after the bangs): ${JSON.stringify(r)}`);
      C.ok(r.bang > 0.3 && r.bangs < 0.75, `a bang beside you: muffled ${r.bang}; one a second: muffled ${Math.round(r.bangs * 100)}% of the time`);
      C.ok(!p.errors.length, 'snd: page errors: ' + p.errors.slice(0, 3).join(' | ')); await p.context().close();
    }
  } catch (e) { C.ok(false, 'crashed: ' + (e.stack || e).toString().slice(0, 500)); }
  finally { await b.close(); }
  return C.fails;
}
