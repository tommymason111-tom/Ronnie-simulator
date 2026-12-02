// EATING SOUNDS (js/audio.js chew/crunch/glug...): what's eaten picks its mouth sound. A crunchy food crunches, a chewy
// one chews, the last bite is swallowed; a can cracks open, glugs while you drink and ends in a gulp and an "ahh"; a
// shake through a straw slurps. Each of those sounds renders offline through the speakers' compressor: not silent, not
// clipping, short. WAV_DIR=<dir> also writes each one out as a .wav to listen to.
// RECORDED SOUNDS (assets/sfx, tools/sfx.py, the sample player in audio.js): every manifest entry's files are there and
// no two are the same file; each food's bite plays that food's own recording, never the same one twice running; a
// drink opens and glugs as itself; each gun's shot and reload are its own; a recording that can't be fetched falls
// back to the synthesised sound; and the game starts just the same with the recordings never arriving.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { launch, newPage, startGame, checker, sleep, ROOT } from './lib/game.mjs';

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
  // ---- the recordings on disk match the manifest and the lines they were made from
  const DIR = path.join(ROOT, 'assets/sfx'), man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8')), lines = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/sfx_lines.json'), 'utf8'));
  const listed = new Set(), sums = new Map();
  for (const [id, e] of Object.entries(man)) for (let k = 1; k <= e.n; k++) { const f = `${id}_${k}.mp3`; listed.add(f);
    if (!fs.existsSync(path.join(DIR, f))) { C.ok(false, `the manifest lists ${f}, which isn't there`); continue; }
    const buf = fs.readFileSync(path.join(DIR, f)), h = crypto.createHash('md5').update(buf).digest('hex'); C.ok(buf.length > 1000, `${f} is only ${buf.length} bytes`);
    C.ok(!sums.has(h), `${f} is the same file as ${sums.get(h)}`); sums.set(h, f); }
  for (const f of fs.readdirSync(DIR)) if (f.endsWith('.mp3')) C.ok(listed.has(f), `${f} isn't in the manifest (python3 tools/sfx.py --manifest)`);
  for (const l of lines) C.ok(man[l.id] && man[l.id].n === (l.variants || 1) && man[l.id].grp === l.grp, `${l.id}: tools/sfx_lines.json wants ${l.variants || 1} in "${l.grp}", the manifest has ${JSON.stringify(man[l.id])}`);
  C.ok(Object.keys(man).length === lines.length, 'the manifest has sounds that aren\'t in tools/sfx_lines.json');
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.route('**/assets/sfx/bite_cookie_*', r => r.abort());      // (a recording that never arrives: the synthesised bite instead)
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
    // ---- the recordings: each food bites as itself, a different recording each time
    const rec = await p.evaluate(async (man) => {
      const A = await import('./js/audio.js'), { FOODS } = await import('./js/config.js'), P = RS.player, wait = (ms) => new Promise(r => setTimeout(r, ms));
      A.initAudio(); await A.audioCtx().resume(); const o = { state: A.audioCtx().state, foods: {}, late: [] };
      const food = (t) => { const it = RS.items.spawn(t, P.head.clone().addScaledVector(P.fwd, 0.5)); it.spawnScale = 1; return it; };
      const eats = Object.keys(FOODS).filter(t => !FOODS[t].prop && !FOODS[t].veg && !FOODS[t].poop && !FOODS[t].drink), its = {};
      for (const t of [...eats, 'carrot', 'can', 'spirit']) its[t] = food(t);      // (seeing one is what fetches its recordings)
      A.loadSfx('guns', 'toygun');
      const need = Object.keys(man).filter(id => man[id].grp === 'food' ? id.replace(/^[a-z]+_/, '') in its : ['eat', 'guns', 'toygun'].includes(man[id].grp));
      for (let i = 0; i < 400 && !need.every(A.sfxReady); i++) await wait(100);
      o.unready = need.filter(id => !A.sfxReady(id));
      for (const t of eats) { const it = its[t], r = o.foods[t] = { smp: [], syn: [] };
        for (let i = 0; i < 2 && !it.dead && it.bitesLeft > 0; i++) { window.__smpLog = []; window.__sfxLog = []; RS.bite(it); r.smp.push(window.__smpLog[0] || ''); r.syn.push(window.__sfxLog[0] || ''); await wait(70); } }
      await wait(400); window.__smpLog = []; RS.bite(its.carrot); o.carrot = window.__smpLog.slice(); await wait(450); o.carrotLate = window.__smpLog.slice();
      window.__smpLog = []; const can = its.can; can.obj.position.copy(P.mouth); can.obj.quaternion.setFromAxisAngle(new RS.THREE.Vector3(1, 0, 0), 2.2); can.obj.updateMatrixWorld(true);
      for (let i = 0; i < 60 && !can.empty; i++) { RS.drink(can, 0.1); await wait(20); } await wait(600); o.can = window.__smpLog.slice();
      // each gun: its own shot, its own reload (a pump shotgun goes in shell by shell, then the pump)
      const { GUNS } = await import('./js/sndkit.js'); o.guns = {};
      for (const G of GUNS) { window.__smpLog = []; const a = A.sfx(G.sfx, null, 0.2); await wait(60); const b2 = A.sfx(G.sfx, null, 0.2); await wait(60); A.sfx('sd_rl_' + G.id, null, 0.2); A.sfx('sd_dry_' + G.id, null, 0.2); await wait(60);
        o.guns[G.id] = { log: window.__smpLog.slice(), sfx: G.sfx, rtype: G.rtype, node: !!(a && b2 && a.stop) }; }
      window.__smpLog = []; A.sfx('sd_shell', null, 0.2, 'sd_shell_beans'); A.sfx('sd_pump', null, 0.2, 'sd_pump_beans'); A.sfx('sd_bolt', null, 0.2, 'sd_bolt_sausage'); A.sfx('sd_step', null, 0.2, 'step_wood'); A.sfx('ph_shot', null, 0.2); o.bits = window.__smpLog.slice();
      // an emote's own prop, an attack's own hit; and a recording nobody asked for is fetched the first time it's played
      A.loadSfx('em_pepsi', 'atk_tackle'); for (let i = 0; i < 100 && !(A.sfxReady('em_pepsi_crunch') && A.sfxReady('atk_tackle')); i++) await wait(100);
      window.__smpLog = []; A.sfx('crunch', null, 0.2, 'em_pepsi_crunch'); A.sfx('tackle', null, 0.2, 'atk_tackle'); o.own = window.__smpLog.slice();
      window.__smpLog = []; A.sfx('hit_wood', null, 0.2); o.first = window.__smpLog.slice(); for (let i = 0; i < 100 && !A.sfxReady('hit_wood'); i++) await wait(100); A.sfx('hit_wood', null, 0.2); o.second = window.__smpLog.slice();
      return o;
    }, man);
    C.ok(rec.own[0] === 'em_pepsi_crunch_1' && rec.own[1] === 'atk_tackle_1', `an emote's or an attack's own recording isn't played: ${rec.own}`);
    C.ok(!rec.first.length && rec.second[0] && rec.second[0].startsWith('hit_wood_'), `a recording isn't fetched the first time its sound is played: ${rec.first} / ${rec.second}`);
    C.ok(rec.state === 'running', `the sound never started in the test page: ${rec.state}`);
    C.ok(!rec.unready.length, `recordings never loaded: ${rec.unready.slice(0, 6)}`);
    for (const [t, r] of Object.entries(rec.foods)) {
      if (t === 'cookie') { C.ok(!r.smp[0].startsWith('bite_') && r.syn[0] === 'crunch', `a cookie whose recording is missing doesn't fall back to the plain crunch: ${JSON.stringify(r)}`); continue; }
      C.ok(r.smp.length && r.smp.every(x => x.startsWith(`bite_${t}_`)), `${t}'s bite isn't its own recording: ${JSON.stringify(r)}`);
      if (r.smp.length > 1 && man['bite_' + t] && man['bite_' + t].n > 1) C.ok(r.smp[0] !== r.smp[1], `${t}: the same recording twice running (${r.smp})`);
    }
    C.ok(rec.carrot[0] === 'bite_carrot_1' && rec.carrotLate.some(x => x.startsWith('bleurgh_')), `a carrot isn't its own bite then the gag: ${rec.carrot} / ${rec.carrotLate}`);
    C.ok(rec.can[0] && rec.can[0].startsWith('open_can_') && rec.can.filter(x => x.startsWith('drink_can_')).length >= 3 && rec.can.some(x => x.startsWith('gulp_')) && rec.can.some(x => x.startsWith('ahh_')), `a can isn't its own crack, glugs, gulp and ahh: ${rec.can}`);
    C.ok(rec.can.every((x, i) => i === 0 || x !== rec.can[i - 1]), `the same recording twice running while drinking: ${rec.can}`);
    for (const [id, g] of Object.entries(rec.guns)) {
      C.ok(g.node && g.log[0] && g.log[0].startsWith(g.sfx + '_') && g.log[1] && g.log[1].startsWith(g.sfx + '_') && g.log[0] !== g.log[1], `${id}'s shot isn't its own recording, a different one each time: ${g.log}`);
      C.ok(g.log.some(x => x.startsWith(`sd_rl_${id}_`)), `${id} has no reload of its own: ${g.log}`);
      C.ok(g.log.some(x => x.startsWith(`sd_dry_${id}_`)), `${id} has no dry fire of its own: ${g.log}`);
    }
    C.ok(['sd_shell_beans_', 'sd_pump_beans_', 'sd_bolt_sausage_', 'step_wood_'].every(k => rec.bits.some(x => x.startsWith(k))) && rec.bits.some(x => x.startsWith('ph_shot_')), `the shotgun's shells and pump, or the toy gun, aren't recordings: ${rec.bits}`);
    console.log(`  ${Object.keys(man).length} recorded sounds, ${listed.size} files; ${Object.keys(rec.foods).length} foods and ${Object.keys(rec.guns).length} guns played as themselves`);
    C.ok(!p.errors.length, 'page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
    // ---- the recordings never arrive (a dead connection): the game still starts, and bites are the synthesised ones
    await p.close();      // (two games at once on a busy machine: the second never loaded)
    const q = await newPage(b, { width: 390, height: 844, mobile: true });
    await q.route('**/assets/sfx/**', () => {});      // (never answered)
    const t0 = Date.now(); await startGame(q, { place: 'pub', mode: 'roam' });
    const dead = await q.evaluate(async () => { const A = await import('./js/audio.js'); A.initAudio(); await A.audioCtx().resume(); window.__smpLog = []; window.__sfxLog = [];
      const it = RS.items.spawn('crisps', RS.player.head.clone()); RS.bite(it); return { smp: window.__smpLog.slice(), syn: window.__sfxLog.slice() }; });
    C.ok(!dead.smp.length && dead.syn[0] === 'crunch', `with no recordings a bite isn't the synthesised one: ${JSON.stringify(dead)}`);
    console.log(`  no recordings: ready and playing in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    C.ok(!q.errors.length, 'page errors (no recordings): ' + [...new Set(q.errors)].slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
