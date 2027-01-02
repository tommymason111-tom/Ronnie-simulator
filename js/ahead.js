// WHAT'S FETCHED FIRST, from the page opening (index.html). A phone's 4G is one narrow line, and everything asked for at once shares it out
// evenly: the squad's models (60 MB), 560 voice clips and the whole game's code were asked for with the title, and Ronnie's own head (1.6 MB) took
// 28 s to come and the menus' pictures 45. So, one lot after another (js/breath.js goFirst / after says whose turn it is):
//   'the title'   his head, and the title's own code. ronnieHero.js says when it's here (or isn't coming)
//   'the pages'   every picture of every menu page, the likeliest first (js/lobbyui.js fetchPages)
//   the rest      the game itself (js/main.js, below), then everybody's models (ragdoll.js preloadModels), then the voices (voices.js)
// A game picked before that has the line to itself at once: main.js is fetched there and then, and nobodyFirst (runGame) lets everything go.
import { getJs } from './getjs.js';
import { after, isIn } from './breath.js';
import './skyroll.js';      // (the sky for the next game: the lobby says which as the room's game starts)

// the game's own code, asked for once; if it can't be got (no signal), again in a moment
let game = null; const nap = (ms) => new Promise(r => setTimeout(r, ms));
// (old and new files mixed: asking again gets the same answer, so the newest page is put on there and then, index.html)
export const theGame = () => game || (game = (async () => { for (let n = 0; ; n++) try { return await getJs('main.js'); } catch (e) { if (window.__mixed) window.__mixed(e && e.message); if (n >= 8) throw e; await nap(1000 * (n + 1)); } })());

// (window.__straight: no title this time, a link straight into a game or a test room, and nothing to wait for. Else breath.js has put
// 'the title' and 'the pages' in the queue as it was loaded, before anybody could ask)
export function opening() {
  if (window.__straight) { theGame(); return; }
  if (window.ronnieMenu) window.ronnieMenu.then(theGame);
  (async () => { await after('the title'); try { await window.LobbyUI.fetchPages(); } catch (e) { console.warn('pages', e); } isIn('the pages'); theGame(); })();
}
