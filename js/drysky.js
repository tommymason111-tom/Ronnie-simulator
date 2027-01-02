// A DRY GAME'S SURFACES ARE BUILT WITHOUT THE PUDDLES, THE RIPPLES AND THE SNOW (a fifth of every one of them, and a phone builds a hundred while it loads): WX_DRY, which every
// material's own list of defines has behind it (three.js reads what's behind a list as well as what's in it). A game that turns wet in the same place gets them put back: all of
// them at once while it loads; or one kind of surface a picture, while the score or the ready card's up (ahead, in setupWeather), so none is ever built in the middle of a game
// (a file of its own, and the first thing in any file that makes a material as it's read: one made before this was there would carry the puddles everywhere)
// (a stand-in made from a material, js/matviews.js, has that one's list)
import * as THREE from 'three';
export const DRY = { WX_DRY: '' }, LISTS = new WeakMap();
Object.defineProperty(THREE.Material.prototype, 'defines', { configurable: true, enumerable: false, get() { for (let o = this; o; o = Object.getPrototypeOf(o)) { const v = LISTS.get(o); if (v) return v; } return DRY; }, set(v) { if (v && typeof v === 'object' && v !== DRY) { if (Object.getPrototypeOf(v) !== DRY) Object.setPrototypeOf(v, DRY); LISTS.set(this, v); } else LISTS.delete(this); } });
