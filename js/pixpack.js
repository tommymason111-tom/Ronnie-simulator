// A SKIN'S PICTURES PACKED FOR THE GAME, OFF THE GAME'S OWN THREAD: from the JPEGs kept with a model (js/picsin.js) to the pixels its skin and its surface
// detail are made of (js/ragdoll.js skinOf, phoneNormal). On the page it was a seventh of a second each on a slow phone, for everybody who
// arrives while you play. The page does it itself where there's no worker or it can't unpack pictures (the same two functions: the same pixels).
// tests/lazyskins.test.mjs
//   skinPix(im, max, make) -> { w, h, px, lum: { w, h, data }, thumb }: the picture at `max` or smaller, solid; its brightness, small; a little copy, 128 x 128
//   normalPix(im, n, make) -> { w, h, px }, or null: its picture was empty
//   packAway(small, max, n) -> { skin, normal } (null: not to be had, do it here)
export function skinPix(im, max, make) {
  const th = make(128, 128), tg = th && th.getContext('2d', { willReadFrequently: true }); if (!tg) throw new Error('canvas refused'); tg.drawImage(im, 0, 0, 128, 128); const thumb = tg.getImageData(0, 0, 128, 128).data; th.width = th.height = 1;
  const k = Math.min(1, max / Math.max(im.width, im.height)), w = Math.round(im.width * k), h = Math.round(im.height * k), c = make(w, h), g = c.getContext('2d', { willReadFrequently: true }); if (!g) throw new Error('canvas refused');
  g.drawImage(im, 0, 0, w, h); const px = g.getImageData(0, 0, w, h).data; c.width = c.height = 1; for (let i = 3; i < px.length; i += 4) px[i] = 255;
  // (its brightness, small, kept: handmesh.js picks the fingers' skin by it, after the picture's gone to the chip. Each small texel the darkest of the
  // picture's under it: the scans' pictures are cut into small pieces, and a point on a piece's edge or on a dark fleck in it read as bright, and
  // painted a remade finger dark (Noah's little finger))
  const lw = Math.min(256, w), lh = Math.max(1, Math.round(h * lw / w)), L = new Uint8Array(lw * lh);
  for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) { let m = 255; for (let yy = Math.floor(y * h / lh), y1 = Math.max(yy + 1, Math.floor((y + 1) * h / lh)); yy < y1; yy++) for (let xx = Math.floor(x * w / lw), x1 = Math.max(xx + 1, Math.floor((x + 1) * w / lw)); xx < x1; xx++) { const o = (yy * w + xx) * 4, l = 0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2]; if (l < m) m = l; } L[y * lw + x] = m; }
  return { w, h, px, lum: { w: lw, h: lh, data: L }, thumb };
}
export function normalPix(im, n, make) {
  const c = make(n, n), g = c.getContext('2d', { willReadFrequently: true }); if (!g) throw new Error('canvas refused'); g.drawImage(im, 0, 0, n, n); const px = g.getImageData(0, 0, n, n).data; c.width = c.height = 1;
  let top = 0; for (let i = 0; i < px.length && !top; i += 4 * 97) top = px[i + 2] * px[i + 3];      // (blue and alpha: a real one is 128-255 blue, solid)
  return top ? { w: n, h: n, px } : null;
}
const SRC = `${skinPix}\n${normalPix}
const make = (w, h) => new OffscreenCanvas(w, h);
onmessage = async (e) => { const { id, data, max, n } = e.data; let im = null;
  try { const D = new DataView(data), len = D.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 20, len))), m = j.materials[0];
    const open = (t) => { const i = j.images[j.textures[t.index].source], v = j.bufferViews[i.bufferView]; return createImageBitmap(new Blob([new Uint8Array(data, 28 + len + v.byteOffset, v.byteLength)], { type: i.mimeType }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); };
    im = await open(m.pbrMetallicRoughness.baseColorTexture); const skin = skinPix(im, max, make); im.close(); im = null;
    let normal; if (m.normalTexture) { im = await open(m.normalTexture); if (im.width <= n) throw new Error('small'); normal = normalPix(im, n, make); im.close(); im = null; }
    postMessage({ id, out: { skin, normal } }, [skin.px.buffer, skin.lum.data.buffer, skin.thumb.buffer, ...(normal ? [normal.px.buffer] : [])]);
  } catch (err) { if (im) im.close(); postMessage({ id, error: String(err && err.message || err) }); } };`;
let W = null, dead = false, n_ = 0; const JOBS = new Map();
// (the browsers three.js's own loader doesn't trust with createImageBitmap either)
const can = () => { if (dead || typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') return false;
  const a = navigator.userAgent, s = /^((?!chrome|android).)*safari/i.test(a) && a.match(/Version\/(\d+)/), f = a.match(/Firefox\/(\d+)/); if ((s && +s[1] < 17) || (f && +f[1] < 98)) return false;
  try { return sessionStorage.getItem('rs_pixpack') !== '0'; } catch (e) { return true; } };
const giveUp = () => { dead = true; for (const f of JOBS.values()) f(null); JOBS.clear(); if (W) W.terminate(); W = null; };
export function packAway(small, max, n) {
  if (!can()) return Promise.resolve(null);
  try { if (!W) { const u = URL.createObjectURL(new Blob([SRC], { type: 'text/javascript' })); W = new Worker(u); setTimeout(() => URL.revokeObjectURL(u), 10000); W.onerror = giveUp; W.onmessage = (e) => { const f = JOBS.get(e.data.id); JOBS.delete(e.data.id); if (f) f(e.data.out || null); }; } }
  catch (e) { dead = true; return Promise.resolve(null); }
  const id = ++n_; return new Promise((ok) => { JOBS.set(id, ok); W.postMessage({ id, data: small, max, n }); setTimeout(() => { if (JOBS.has(id)) giveUp(); }, 15000); });      // (never answered: the page does this one, and the rest)
}
