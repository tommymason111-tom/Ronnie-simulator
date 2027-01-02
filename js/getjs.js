// A PIECE OF THE GAME FETCHED WHEN IT'S NEEDED: getJs('garage3d.js'), its name from js/. Every file it needs comes first, each one asked for again if it's dropped, and then
// it's imported: why, and how, is at window.getJs in index.html (an iPhone never asks again for a file that was dropped once). Never import('./...') in js/.
// (A page that isn't the game's own, a studio's or a test's, has no window.getJs: it's a plain import there.)
export const getJs = (f) => (typeof window !== 'undefined' && window.getJs ? window.getJs(f) : import('./' + f));
