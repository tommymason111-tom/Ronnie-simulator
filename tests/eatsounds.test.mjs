// EATING SOUNDS (js/audio.js chew/crunch/glug...): what's eaten picks its mouth sound. A crunchy food crunches, a chewy
// one chews, the last bite is swallowed; a can cracks open, glugs while you drink and ends in a gulp and an "ahh"; a
// shake through a straw slurps. Each of those sounds renders offline through the speakers' compressor: not silent, not
// clipping, short. WAV_DIR=<dir> also writes each one out as a .wav to listen to.
import fs from 'fs';
import path from 'path';
import { launch, newPage, startGame, checker, sleep } from './lib/game.mjs';

const KINDS = { crunch: 'crunch', chew: 'chomp', munch: 'munch', squish: 'squish', drink: 'glug', slurp: 'slurp', can: 'psst', gulp: 'gulp', ahh: 'ahh' };

function wav(file, data, rate) {
  const b = Buffer.alloc(44 + data.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + data.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(data.length * 2, 40);
  data.forEach((v, i) => b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(v * 32767))), 44 + i * 2));
  fs.writeFileSync(file, b);
}

export default async function () {
  const C = checker('eatsounds'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'roam' });
    await p.click('#play-flat').catch(() => {});
    // ---- the right sound for what's eaten
    const bites = await p.evaluate(() => {
      RS.renderer.setAnimationLoop(null); RS.sim(0.5); const P = RS.player, out = {};
      const food = (t) => { const it = RS.items.spawn(t, P.head.clone().addScaledVector(P.fwd, 0.5)); it.spawnScale = 1; return it; };
      const eatAll = (t) => { window.__sfxLog = []; const it = food(t); for (let i = 0; i < 9 && !it.dead && it.bitesLeft > 0; i++) RS.bite(it); return window.__sfxLog.slice(); };
      out.crisps = eatAll('crisps'); out.burger = eatAll('burger'); out.doughnut = eatAll('doughnut');
      const drink = (t) => { window.__sfxLog = []; const it = food(t); it.obj.position.copy(P.mouth); it.obj.quaternion.setFromAxisAngle(new RS.THREE.Vector3(1, 0, 0), 2.2); it.obj.updateMatrixWorld(true);
        for (let i = 0; i < 60 && !it.empty; i++) RS.drink(it, 0.1); return { log: window.__sfxLog.slice(), empty: !!it.empty }; };
      out.can = drink('can'); out.shake = drink('shake');
      return out;
    });
    await sleep(700);      // (the swallow and the "ahh" come a moment after)
    const later = await p.evaluate(() => window.__sfxLog.slice());
    C.ok(bites.crisps.includes('crunch') && !bites.crisps.includes('chomp'), `crisps don't crunch: ${bites.crisps}`);
    C.ok(bites.burger.includes('chomp') && !bites.burger.includes('crunch'), `a burger isn't chewed: ${bites.burger}`);
    C.ok(bites.doughnut.includes('squish'), `a doughnut isn't a soft chew: ${bites.doughnut}`);
    C.ok(bites.can.empty && bites.can.log.includes('psst') && bites.can.log.filter(n => n === 'glug').length >= 3 && bites.can.log.includes('gulp'), `a can doesn't crack, glug and gulp: ${JSON.stringify(bites.can)}`);
    C.ok(!bites.can.log.includes('slurp'), 'a can is slurped like a straw');
    C.ok(bites.shake.empty && bites.shake.log.includes('slurp') && !bites.shake.log.includes('psst'), `a shake isn't slurped through its straw: ${JSON.stringify(bites.shake)}`);
    C.ok(later.includes('ahh'), `no "ahh" after the last drink: ${later}`);
    const eaten = await p.evaluate(async () => { window.__sfxLog = []; const it = RS.items.spawn('cookie', RS.player.head.clone()); RS.bite(it); await new Promise(r => setTimeout(r, 400)); return window.__sfxLog.slice(); });
    C.ok(eaten[0] === 'crunch' && eaten.includes('gulp'), `the last bite of a cookie isn't a crunch then a swallow: ${eaten}`);

    // ---- every eating sound, rendered offline: heard, never clipping, short
    const r = await p.evaluate(async (names) => {
      const A = await import('./js/audio.js'), o = {};
      for (const n of names) { const buf = await A.renderSound(n, { seconds: 2, rate: 22050 }); const x = buf.getChannelData(0), raw = buf.getChannelData(1); let pk = 0, rp = 0, last = 0, ss = 0;
        for (let i = 0; i < x.length; i++) { const a = Math.abs(x[i]); if (a > pk) pk = a; if (Math.abs(raw[i]) > rp) rp = Math.abs(raw[i]); if (a > 0.003) last = i; ss += x[i] * x[i]; }
        o[n] = { pk, rp, dur: last / 22050, rms: Math.sqrt(ss / Math.max(1, last)), data: Array.from(x.subarray(0, Math.min(x.length, last + 2205))) }; }
      return o;
    }, [...new Set(Object.values(KINDS))]);
    for (const [kind, n] of Object.entries(KINDS)) {
      const f = r[n];
      C.ok(f.pk > 0.05 && f.rms > 0.005, `${n} is (nearly) silent: peak ${f.pk.toFixed(3)}`);
      C.ok(f.pk < 1 && f.rp < 2.2, `${n} clips: peak ${f.pk.toFixed(2)}, into the compressor ${f.rp.toFixed(2)}`);
      C.ok(f.dur > 0.08 && f.dur < 1.2, `${n} lasts ${f.dur.toFixed(2)}s`);
      if (process.env.WAV_DIR) { fs.mkdirSync(process.env.WAV_DIR, { recursive: true }); wav(path.join(process.env.WAV_DIR, kind + '.wav'), f.data, 22050); }
    }
    console.log('  ' + Object.entries(KINDS).map(([k, n]) => `${k} ${r[n].dur.toFixed(2)}s pk ${r[n].pk.toFixed(2)}`).join(', '));
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
