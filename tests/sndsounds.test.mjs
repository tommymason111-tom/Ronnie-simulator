// SEARCH & DESTROY KEEPS ONLY THE SOUNDS IT CAN PLAY (js/audio.js sfxOff, modes.js soundsOff): the pub fills with food as
// it's built and every bit of it asks for its own bites, so a match used to fetch ~100 of them ahead of the guns' own and
// keep ~10MB decoded all game. In S&D: no food's or power-up's recording is fetched or kept, every one of the guns' is in
// before the round's live, and the eating ones the sound settings play (a chomp, a rustle) are still there. The next game
// gets its own back: the power-ups' and the bites of whatever's lying about; and S&D again lets go of them. The menus' tune
// (4.5MB) goes for the match too, and is made again as the game's left: it plays on in the menus as it always did.
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('sndsounds'), b = await launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }), asked = []; p.on('request', (r) => { const m = r.url().match(/assets\/sfx\/([a-z_0-9]+?)_\d+\.mp3/); if (m) asked.push(m[1]); });
    await startGame(p, { place: 'pub', mode: 'snd' });
    const first = await p.evaluate(async () => { const A = await import('./js/audio.js'), man = await (await fetch('./assets/sfx/manifest.json')).json(), zz = (t) => new Promise(r => setTimeout(r, t)); A.initAudio();
      const ids = (g) => Object.keys(man).filter(k => man[k].grp === g), all = (g) => ids(g).every(A.sfxReady), until = async (f, ms) => { const t = performance.now(); while (!f() && performance.now() - t < ms) await zz(50); return f(); };
      window.__T = { A, man, zz, ids, all, until }; const s = RS.director.snd, o = {}; o.guns = await until(() => all('guns'), 60000); o.phase = s.phase; o.eat = await until(() => all('eat'), 20000); await zz(500); o.g = A.sfxGroups(); return o; });
    const man = await p.evaluate(() => __T.man), off = asked.filter(id => man[id] && ['food', 'power'].includes(man[id].grp)), mb = (n) => +((n || 0) / 1048576).toFixed(1);
    console.log('  sndsounds first match:', first.phase, JSON.stringify(Object.fromEntries(Object.entries(first.g).map(([k, v]) => [k, mb(v)]))), 'MB;', asked.length, 'recordings fetched,', off.length, "it can't play");
    C.ok(!off.length && !first.g.food && !first.g.power, `S&D fetched or kept what it can't play: ${off.slice(0, 5)} (${off.length}), ${mb(first.g.food)}MB of food, ${mb(first.g.power)}MB of power-ups`);
    C.ok(first.guns && first.phase !== 'live', `the guns' own sounds weren't all in before the round was live (${first.guns}, ${first.phase})`); C.ok(first.eat, 'the eating sounds went as well: the sound settings play them');
    const next = await p.evaluate(async () => { const T = __T, o = {}; RS.renderer.setAnimationLoop(null); RS.newGame('roam'); for (let i = 0; i < 150; i++) RS.sim(1 / 30);      // (stepped, then left still: drawing it here takes all the page's time, and nothing gets decoded)
      o.power = await T.until(() => T.all('power'), 20000);
      const about = () => [...new Set(RS.items.items.filter(i => !i.dead).map(i => 'bite_' + ((i.def && i.def.sfx) || i.type)))].filter(k => T.man[k]); o.lying = about().length;
      o.bites = await T.until(() => about().every(T.A.sfxReady), 20000); o.none = about().filter(k => !T.A.sfxReady(k)); return o; });
    console.log('  sndsounds the next game:', JSON.stringify(next)); C.ok(next.power && next.lying > 5 && next.bites, `the next game didn't get its sounds back: ${JSON.stringify(next)}`);
    const again = await p.evaluate(async () => { const T = __T, A = T.A, o = {}; A.titleMusic(true); o.made = await T.until(A.titleKept, 10000); A.titleMusic(false, 0.05); await T.zz(400);      // (as the menus leave it)
      RS.newGame('snd'); await T.zz(1500); return { ...o, kept: A.titleKept(), g: A.sfxGroups(), guns: T.all('guns') }; });
    C.ok(again.guns && !again.g.food && !again.g.power, `S&D again: guns in ${again.guns}, ${mb(again.g.food)}MB of food, ${mb(again.g.power)}MB of power-ups`);
    const back = await p.evaluate(async () => { const T = __T, A = T.A, t0 = performance.now(), o = {}; window.__gameExit('title'); o.left = Math.round(performance.now() - t0); A.titleMusic(true); o.on = await T.until(A.titlePlaying, 3000); o.made = await T.until(A.titleKept, 10000); o.ms = Math.round(performance.now() - t0); await T.zz(800); o.still = A.titlePlaying(); return o; });
    console.log('  sndsounds the menus\' tune:', JSON.stringify({ made: again.made, inTheMatch: again.kept, back })); C.ok(again.made && !again.kept, `the menus' tune wasn't let go of for the match: ${again.made}, ${again.kept}`); C.ok(back.on && back.made && back.still, `the menus' tune didn't come back: ${JSON.stringify(back)}`);
    const errs = p.errors.filter(e => !/glTexStorage2D: One or more image dimensions are not positive|glGenerateMipmap: Texture format does not support/.test(e)); C.ok(!errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));      // (WebKit's two about Oliver's empty armband picture: known, on live too)
  } finally { await b.close(); }
  return C.fails;
}
