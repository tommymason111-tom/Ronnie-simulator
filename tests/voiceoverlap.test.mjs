// ONE VOICE AT A TIME (voices.js): lines fired together from several speakers (Tommy twice, Ronnie, another player's
// Ronnie line from a room ('rsay'), the narrator) never play over each other: each clip's [start, start + length]
// is clear of every other's (a character who starts while the narrator talks turns it down, but here everyone asked together: none overlap at all). The
// important ones (Tommy's attack-level line, the narrator's story line) still play; the ones dropped still show.
// Then: Tommy's EAT YOUR GREENS emote (a player's body, main.js SquadPuppet) reads its words out in his clips, and an
// attack cuts in: Tommy mid-line, an attack card comes up, his clip stops within ~0.2s and the narrator's card starts.
import { launch, newPage, startGame, checker, ROOT } from './lib/game.mjs';
import fs from 'fs'; import path from 'path';

export default async function () {
  const C = checker('voiceoverlap');
  const J = (w) => JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/voice_lines', w + '.json'), 'utf8')).map(l => l.t).filter(t => !/[*[(]/.test(t));
  const tom = J('tommy'), nar = J('narrator');
  const b = await launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'roam' });
    await p.evaluate(async () => { const A = await import('./js/audio.js'); A.initAudio(); try { await A.audioCtx().resume(); } catch (e) {} });
    const r = await p.evaluate(async ({ tom, nar }) => {
      const V = await import('./js/voices.js'), w = (t) => new Promise(res => setTimeout(res, t));
      const ok = [tom[0], tom[1]].every(t => V.hasClip('tommy', t)) && V.hasClip('narrator', nar[0]);
      for (let i = 0; i < 100 && !V.hasClip('narrator', nar[0]); i++) await w(100);
      RS.renderer.setAnimationLoop(null); RS.sim(1);
      const n0 = V.PLAYED.length, shown = [];
      // all at once: Tommy (an attack-level line), Ronnie (you), a room's Ronnie (rsay, through a player's sayLine), the narrator
      RS.tommy.speakT = 0; RS.tommy.voicePending = false; RS.tommy.say(tom[0], 5);
      RS.ronnie.say('bite', { force: true });      // (not a hit: that one cuts in, below)
      const rl = 'Go on then, Aidan. Just the one.';
      RS.net.on.rsay({ t: 'rsay', i: V.lineHash(V.cleanLine(rl)) }, { id: 'a', char: 'ronnie', avatar: { sayLine: (t) => { if (!V.voiceLine('ronnie', t, null, { key: 'chat_a', onStart: () => shown.push(t) })) shown.push(t); } } });
      RS.narrator.say(nar[0], { now: true });
      await w(500); RS.tommy.speakT = 0; RS.tommy.say(tom[1], 5);      // (Tommy again, mid-line: after his first, never on top)
      for (let i = 0; i < 300; i++) { await w(100); if (V.PLAYED.length >= n0 + 3 && !V.othersTalking([]) ) break; }
      await w(300);
      // Tommy's greens emote, on a player's body: his words, in his voice
      const n1 = V.PLAYED.length, av = RS.net.makeAvatar({ id: 'vt', name: 'VT', char: 'tommy' });
      for (let i = 0; i < 200 && !(av.c.rag && av.c.rag.mesh); i++) await w(100);
      const P = RS.player, at = P.head.clone().add({ x: 0, y: 0, z: -2 }), pose = { t: 'p', c: 'tommy', h: [at.x, 1.62, at.z], q: [0, 0, 0, 1], l: [at.x - 0.25, 1, at.z], rh: [at.x + 0.25, 1.05, at.z], s: 1, st: 0, flat: 1 };
      av.update(1 / 30, pose); av.doEmote('broccoli');
      for (let i = 0; i < 70; i++) { av.update(0.1, pose); await w(100); }
      for (let i = 0; i < 40 && V.othersTalking([]); i++) await w(100);
      const emo = V.PLAYED.slice(n1).filter(x => x.who === 'tommy').map(x => x.h);
      // an attack cuts in: Tommy mid-line, then the attack card (the narrator reads it)
      const long = tom.find(t => t.length > 60); await w(300); RS.tommy.speakT = 0; RS.tommy.voicePending = false; RS.tommy.say(long, 3);
      for (let i = 0; i < 60 && !V.PLAYED.slice(n1).some(x => x.h === V.lineHash(V.cleanLine(long))); i++) await w(50);
      await w(400); const tA = performance.now(); RS.director.showAnnounce({ id: 'noah', name: 'Noah' }, 'tackle');
      for (let i = 0; i < 60 && !V.PLAYED.slice(n1).some(x => x.who === 'narrator' && x.t > tA); i++) await w(50);
      const tl = V.PLAYED.slice(n1).find(x => x.h === V.lineHash(V.cleanLine(long))), card = V.PLAYED.slice(n1).find(x => x.who === 'narrator' && x.t > tA);
      const cut = { tommy: tl && { t: tl.t, dur: tl.dur, cut: tl.cut }, card: card && { t: card.t, pri: card.pri }, tA, bubble: RS.tommy.bubble.visible };
      await w(3000);
      return { emo, wantEmo: ['HERE COMES THE AEROPLANE, RON...', 'EAT YOUR GREENS!'].map(t => V.lineHash(t)), cut, ok, pl: V.PLAYED.slice(n0, n1).map(x => ({ who: x.who, key: x.key, h: x.h, t: x.t, dur: x.dur })), want: { t1: V.lineHash(V.cleanLine(tom[1])), n: V.lineHash(V.cleanLine(nar[0])) }, shown };
    }, { tom, nar });
    C.ok(r.ok, 'the test lines have no clips');
    const pl = r.pl; console.log('  played: ' + pl.map(x => `${x.key}@${Math.round(x.t)}+${Math.round(x.dur * 1000)}`).join(', '));
    const over = [];
    for (let i = 0; i < pl.length; i++) for (let j = i + 1; j < pl.length; j++) {
      const [a, c] = pl[i].t <= pl[j].t ? [pl[i], pl[j]] : [pl[j], pl[i]];
      if (c.t < a.t + a.dur * 1000 - 30) over.push(`${c.key} started ${Math.round(a.t + a.dur * 1000 - c.t)}ms before ${a.key} finished`);
    }
    C.ok(!over.length, 'voices on top of each other: ' + over.join('; '));
    C.ok(pl.some(x => x.who === 'tommy' && x.h === r.want.t1), "Tommy's important line was lost: " + JSON.stringify(pl));
    C.ok(pl.some(x => x.who === 'narrator' && x.h === r.want.n), "the narrator's story line was lost: " + JSON.stringify(pl));
    C.ok(r.shown.length === 1, "the room's Ronnie line was never shown: " + JSON.stringify(r.shown));
    C.ok(r.wantEmo.every(h => r.emo.includes(h)), `Tommy's greens emote wasn't read out in his voice: ${JSON.stringify(r.emo)}`);
    const k = r.cut; console.log('  attack: ' + JSON.stringify(k));
    C.ok(k.tommy && k.tommy.cut && k.card && k.tommy.cut - k.tA < 200 && k.card.t - k.tommy.cut < 200 && k.card.t >= k.tommy.cut - 5, `the attack didn't cut in: ${JSON.stringify(k)}`);
    C.ok(k.bubble === false, "Tommy's bubble stayed up after he was cut off");
    C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 3).join(' | '));
    await p.context().close();
  } finally { await b.close(); }
  return C.fails;
}
