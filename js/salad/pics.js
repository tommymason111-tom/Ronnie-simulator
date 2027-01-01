// ROCKET LEAGUE's locker pictures (tools/salad/pack.mjs): everybody's 2nd, 3rd and 4th cars, the balls and the trails, one file got once. They stay as they came till one's
// on the page, so it's only the few you're looking at that are ever unpacked (a car's 0.5 MB, a ball's or a trail's 0.15)
//   await packIn()     here, or tried
//   packed(name)       its address, or ''  ('ronnie2', 'b_beach', 't_snow')
const MADE = 'e2444734'; let P = null, URLS = new Map();
export function packIn() { return P || (P = fetch('./assets/salad/pics.bin?v=' + MADE).then(r => { if (!r.ok) throw new Error('pics ' + r.status); return r.arrayBuffer(); }).then(b => { const n = new Uint32Array(b, 0, 1)[0], h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); for (const [k, [a, l]] of Object.entries(h)) URLS.set(k, URL.createObjectURL(new Blob([new Uint8Array(b, 4 + n + a, l)], { type: 'image/webp' }))); return true; }).catch(e => { P = null; console.warn('salad pics', e && e.message); return false; })); }
export const packed = (k) => URLS.get(k) || '', names = () => [...URLS.keys()];
