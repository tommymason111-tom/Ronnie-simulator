// EVERYBODY'S HANDS FROM THEIR FILES IN EVERY GAME, not only Search & Destroy (js/ragdoll.js fetchModel asks for a person's as it asks for their model; js/bodyprep.js),
// 390x844 with touch: a game with the whole squad in the pub measures nobody's hands. (Measured, each one threw away tens of MB of numbers and took a third of a second,
// just as the phone's fullest.) That the bodies are the same either way is bodyprep.test.mjs's.
import { launch, phonePage, soloMenus, sleep } from './lib/memsweep.mjs'; import { checker } from './lib/game.mjs';
export default async function () {
  const C = checker('prepall'), b = await launch(), p = await phonePage(b); await p.goto('http://game.local/index.html'); await sleep(2000);
  await soloMenus(p, 'pub', 'everyone');
  const s = await p.evaluate(async () => { const { prepStats: s } = await import('./js/bodyprep.js'); return { used: s.used, made: s.made, ms: Math.round(s.ms) }; });
  console.log('  prepall: pub, everyone: ' + JSON.stringify(s));
  C.ok(s.used >= 10, `only ${s.used} people's hands came from their files`); C.ok(s.made === 0, `${s.made} people's hands were measured while the game loaded, with a file there for each`);
  C.ok(!p.errors.length, 'page errors: ' + p.errors.slice(0, 2).join(' | ')); await b.close(); return C.fails;
}
