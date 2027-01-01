// THE CHARACTERS' FACES (js/faces.js): one place for every character's picture, for anything that draws a face (the eat meter's
// portrait ring so far). A drawn comic-ink headshot dropped in as assets/portraits/ink/<id>.webp is used as soon as
// it's there (square, the head filling it); until then it's the character's 3D portrait (assets/portraits/<id>.webp,
// 240x240, the whole upper body), cropped to the head. Nothing else to change when the ink ones arrive.
const cache = new Map(), loaded = [];
// onFaceLoad(fn): fn(id) whenever a face's picture finishes loading (the eat meter redraws, so it never sits on the placeholder)
export function onFaceLoad(fn) { loaded.push(fn); }
export function offFaceLoad(fn) { const i = loaded.indexOf(fn); if (i >= 0) loaded.splice(i, 1); }
const told = (id) => { for (const fn of loaded) try { fn(id); } catch (e) {} };
export const inkURL = (id) => `./assets/portraits/ink/${id}.webp${window.FACE_V || ''}`;
export const portraitURL = (id) => `./assets/portraits/${window.FACE_D || ''}${id}.webp${window.FACE_V || ''}`;
const HEAD = [52, 6, 136, 136];      // (where the head is in a 240x240 3D portrait: x, y, w, h)
const clean = (id) => String(id || 'ronnie').toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'ronnie';
// face(id): { img, crop } — img is null until a picture has loaded; crop is the [x, y, w, h] to draw (null = all of it)
export function face(id) {
  id = clean(id); let f = cache.get(id); if (f) return f;
  f = { id, img: null, crop: null, ink: false }; cache.set(id, f);
  const old = () => { if (id !== 'ronnie' && f.tried) return; f.tried = true; const im = new Image();
    im.onload = () => { if (f.ink) return; f.img = im; const k = (im.naturalWidth || 240) / 240; f.crop = HEAD.map(v => v * k); told(id); };
    im.onerror = () => { if (id !== 'ronnie') { const r = face('ronnie'); f.img = r.img; f.crop = r.crop; } };
    im.src = portraitURL(id); };
  const ink = new Image();
  ink.onload = () => { f.ink = true; f.img = ink; f.crop = null; told(id); };
  ink.onerror = old;      // (no ink headshot for them yet: the 3D portrait)
  ink.src = inkURL(id);
  return f;
}
// draw a face in a circle (centre x, y, radius r) on a 2D canvas; false if the picture isn't loaded yet
export function drawFace(g, id, x, y, r) {
  const f = face(id); if (!f.img || !f.img.complete || !f.img.naturalWidth) return false;
  g.save(); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.clip();
  const [sx, sy, sw, sh] = f.crop || [0, 0, f.img.naturalWidth, f.img.naturalHeight];
  g.drawImage(f.img, sx, sy, sw, sh, x - r, y - r, r * 2, r * 2); g.restore(); return true;
}
