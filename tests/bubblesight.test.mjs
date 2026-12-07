// SPEECH BUBBLES ONLY FOR PEOPLE YOU CAN SEE (js/bubblesight.js, 2.31.259; the owner's iPhone, in a room in Ian's
// garden: two bubbles floated over the back of the house with nobody there, their talkers behind its wall, and their
// words were squashed and smeared). Upright phone first (390x844), then the Quest (IWER), then a computer (1280x720):
//  - someone talking behind the house wall (checked by drawing them: not one pixel of them shows): no bubble at all;
//  - out in the garden in front of you: it fades in (never pops), its box over their head and near them, its tail's tip
//    just over the top of their head;
//  - in and out of sight every 0.1s (a doorway's edge): it doesn't flicker; out of sight for good, it fades out;
//  - you look away (off the screen): gone;
//  - (2.31.262, the owner's call) always at the same spot over his head, from near and far, as the owner drew it: never
//    moved or hidden for the HUD (a panel and a banner over it: they're drawn over it), and two talking may overlap, the
//    nearer one's on top, in an order that doesn't flicker when they're about as far off;
//  - its picture's mipmapped (sharp from far off), and its font is never Helvetica Neue or Impact (an iPhone's
//    squashed Condensed Black);
//  - (phone) a player in a room: their chat is a bubble over their name tag, never on it, and not shown behind the wall.
// SHOTS=dir saves the phone's pictures (a bubble over a speaker, and the same line from behind the wall).
import { launch, newPage, startGame, sleep, checker } from './lib/game.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
const SHOTS = process.env.SHOTS || '', ONLY = (process.env.ONLY || 'phone,room,quest,pc').split(',');
const SPOT = { eye: [-2, -4.5], hid: [-2, 6], seen: [-2, -1.2] };      // (you on the lawn facing the back of the house; inside it; out on the lawn)

// (in the page) the checks on a phone or a computer, the game stepped by hand. -> { rows, bad }
const SOLO = async ([SPOT, label]) => {
  RS.renderer.setAnimationLoop(null);
  const P = RS.player, T = RS.tommy, ALL = T.constructor.ALL, W = innerWidth, H = innerHeight, out = { label, bad: [], rows: {} }, V = RS.THREE.Vector3;
  for (const c of RS.cast) { c.active = false; c.attacks = false; c.roamAct = null; c.stayPut = true; }
  RS.director.updateRoam = () => {};
  { const bn = RS.scene.children.find(o => o.isSprite && o.renderOrder === 15); if (bn) bn.visible = false; }      // (the mode's banner gone: 6b puts one over a bubble on purpose)
  const other = [...ALL].find(c => c !== T && c.bubble && c.rag && c.rag.mesh && !c.mpPuppet && !c.netDriven && c.showLine);
  const hush = () => { for (const c of ALL) if (c.bubble) { c.bubble.visible = false; c.speakT = 0; } };
  const put = (c, [x, z]) => { c.state = 'idle'; c.path = null; c.glide = null; c.activity = null; c.rag.placeAt(x, z, 0); };
  const look = (yaw = Math.PI, eye = SPOT.eye) => { P.rig.position.set(eye[0], 0, eye[1]); P.rig.rotation.y = 0; P.flatYaw = yaw; P.flatPitch = -0.05; };
  const step = (s) => RS.sim(s, 1 / 30);
  const op = (c) => c.bubble.visible ? c.bubble.material.opacity : 0;
  const box = (s) => { const cam = P.camera, p = s.getWorldPosition(new V()), v = p.clone().project(cam), d = Math.max(0.05, cam.getWorldPosition(new V()).distanceTo(p)), ppm = H / (2 * Math.tan(cam.fov * Math.PI / 360) * d), cx = (v.x + 1) / 2 * W, cy = (1 - v.y) / 2 * H;
    return { x0: cx - s.scale.x * 0.96 * ppm / 2, x1: cx + s.scale.x * 0.96 * ppm / 2, y0: cy - s.scale.y * 0.91 * ppm / 2, y1: cy + s.scale.y * 0.91 * ppm / 2 }; };
  const px = (p) => { const v = p.clone().project(P.camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
  const topOf = (c) => c.headTop(new V());
  // (is any of them drawn? their body drawn against it hidden, from your eye: the pixels that change)
  const cv = document.createElement('canvas'); cv.width = RS.renderer.domElement.width; cv.height = RS.renderer.domElement.height; const g = cv.getContext('2d', { willReadFrequently: true });
  const grab = () => { RS.renderer.render(RS.scene, P.camera); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(RS.renderer.domElement, 0, 0); return g.getImageData(0, 0, cv.width, cv.height).data; };
  const pixelsOf = (c) => { const bv = []; for (const o of ALL) if (o.bubble) { bv.push([o.bubble, o.bubble.visible]); o.bubble.visible = false; }
    const A = grab(); c.rag.group.visible = false; const B = grab(); c.rag.group.visible = true; for (const [b, v] of bv) b.visible = v;
    let n = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 30) n++; return n; };
  hush(); look(); put(T, SPOT.hid); if (other) put(other, [SPOT.hid[0] + 1.5, SPOT.hid[1]]); step(0.3);
  out.rows.hiddenPixels = pixelsOf(T);
  if (out.rows.hiddenPixels > 0) out.bad.push(`${label}: Tommy's spot behind the house wall isn't hidden (${out.rows.hiddenPixels} pixels of him show)`);
  // 1. behind the wall: never a bubble
  const LINE = 'Doing a barbecue review for the channel. Ian\'s salad: one star. Harry H: five plates.';
  T.showLine(LINE, 3, 0); let mx = 0, noted = 0;
  for (let i = 0; i < 30; i++) { step(1 / 30); mx = Math.max(mx, op(T)); if (RS.notes().some(n => n.k === 'speech ' + T.id)) noted++; }
  out.rows.behindWall = { maxOpacity: +mx.toFixed(2), noted };
  if (mx > 0.02 || noted) out.bad.push(`${label}: a bubble showed for Tommy behind the house wall (opacity up to ${mx.toFixed(2)}, ${noted} frames on the screen)`);
  out.hidShot = true;
  // 2. out on the lawn: fades in, over his head
  put(T, SPOT.seen); const ramp = []; for (let i = 0; i < 18; i++) { step(1 / 30); ramp.push(+op(T).toFixed(2)); }
  out.rows.ramp = ramp; out.rows.seenPixels = pixelsOf(T);
  if (out.rows.seenPixels < 200) out.bad.push(`${label}: Tommy's spot on the lawn isn't in view (${out.rows.seenPixels} pixels)`);
  let jump = 0; for (let i = 1; i < ramp.length; i++) jump = Math.max(jump, ramp[i] - ramp[i - 1]);
  if (ramp[ramp.length - 1] < 0.95) out.bad.push(`${label}: Tommy in plain sight, his bubble didn't come up: ${ramp.join(' ')}`);
  if (jump > 0.4 || ramp[0] > 0.4) out.bad.push(`${label}: his bubble popped up instead of fading in: ${ramp.join(' ')}`);
  { const r = box(T.bubble), [hx, hy] = px(topOf(T)), [tx, ty] = px(T.bubble.userData.tip || T.bubble.position); out.rows.box = [r.x0, r.y0, r.x1, r.y1].map(Math.round); out.rows.head = [hx, hy].map(Math.round); out.rows.tip = [tx, ty].map(Math.round);
    if (r.y1 > hy + 1) out.bad.push(`${label}: his bubble's box (${out.rows.box}) isn't above his head (y ${Math.round(hy)})`);
    if (hy - r.y1 > H * 0.32) out.bad.push(`${label}: his bubble floats ${Math.round(hy - r.y1)}px over his head`);
    if (hx < r.x0 - 4 || hx > r.x1 + 4) out.bad.push(`${label}: his bubble isn't over him (box ${out.rows.box}, head x ${Math.round(hx)})`);
    if (Math.abs(tx - hx) > 4 || ty > hy || hy - ty > 0.9 * (r.y1 - r.y0)) out.bad.push(`${label}: the tail's tip (${out.rows.tip}) isn't just over his head (${out.rows.head})`);
    // THE PAGE DRAWS IT (bubbledom.js, 2.31.267: sharp at 3 pixels a point): its box where the sprite's is, the sprite
    // itself drawn with no colour, the words the page's own text, the name a bold tab in his colour that reads
    const el = RS.bubbleEl(T), q = el && el.getBoundingClientRect(), nm = el && el.querySelector('.rsb-name'), say = el && el.querySelector('.rsb-say');
    const px2 = (e) => e ? parseFloat(getComputedStyle(e).fontSize) : 0, lum = (c) => { const m = c.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; };
    const con = nm ? (() => { const a = lum(getComputedStyle(nm).backgroundColor), b = lum(getComputedStyle(nm).color); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); })() : 0;
    out.rows.page = el ? { box: [q.left, q.top, q.right, q.bottom].map(Math.round), spriteColour: T.bubble.material.colorWrite, words: say && say.textContent.slice(0, 40), wordsPx: +px2(say && say.firstChild).toFixed(1), name: nm && nm.textContent, namePx: +px2(nm).toFixed(1), nameContrast: +con.toFixed(1), dpr: devicePixelRatio } : null;
    if (!el) out.bad.push(`${label}: on a screen, his bubble isn't drawn by the page (bubbledom.js)`);
    else { const P = out.rows.page;
      const tol = Math.max(3, 0.05 * (r.x1 - r.x0));      // (this test's box is from the straight-line distance; the page's is the true perspective, a touch bigger off the middle)
      if (Math.abs(q.left - r.x0) > tol || Math.abs(q.top - r.y0) > tol || Math.abs(q.right - r.x1) > tol || Math.abs(q.bottom - r.y1) > tol) out.bad.push(`${label}: the page's bubble isn't where its sprite is: ${JSON.stringify(P)} vs ${[r.x0, r.y0, r.x1, r.y1].map(Math.round)}`);
      if (P.spriteColour) out.bad.push(`${label}: the sprite's drawn as well as the page's bubble`);
      if (!P.words || !LINE.startsWith(P.words.replace(/\s+/g, ' ').trim().slice(0, 10))) out.bad.push(`${label}: the page's bubble hasn't got his words: ${JSON.stringify(P)}`);
      if (!nm || P.name !== String(T.name).toUpperCase() || P.namePx < 0.6 * P.wordsPx || P.nameContrast < 4.5) out.bad.push(`${label}: his name isn't a clear tab (big enough, in colours that read): ${JSON.stringify(P)}`); } }
  out.seenShot = true;
  // 3. flickering in and out of sight every 0.1s: no flicker; then gone for good: fades out
  let lo = 1; for (let i = 0; i < 12; i++) { put(T, i % 2 ? SPOT.seen : SPOT.hid); for (let k = 0; k < 3; k++) { step(1 / 30); lo = Math.min(lo, op(T)); } }
  out.rows.flickerLow = +lo.toFixed(2); if (lo < 0.6) out.bad.push(`${label}: in and out of sight every 0.1s, the bubble flickered (down to ${lo.toFixed(2)})`);
  put(T, SPOT.hid); const fall = []; for (let i = 0; i < 24; i++) { step(1 / 30); fall.push(+op(T).toFixed(2)); }
  out.rows.fall = fall; if (fall[fall.length - 1] > 0.02) out.bad.push(`${label}: behind the wall for good, his bubble stayed: ${fall.join(' ')}`);
  if (fall.some((v, i) => i && fall[i - 1] - v > 0.4)) out.bad.push(`${label}: his bubble vanished at once instead of fading: ${fall.join(' ')}`);
  // 4. off the screen (you look away)
  put(T, SPOT.seen); step(0.6); const before = op(T); look(0); step(0.8); out.rows.lookAway = [+before.toFixed(2), +op(T).toFixed(2)];
  if (op(T) > 0.02) out.bad.push(`${label}: looking away from Tommy, his bubble still showed (${op(T).toFixed(2)})`);
  look(); step(0.3);
  // 5. two talking, one nearer: their bubbles may overlap, the nearer one's drawn on top (after it, its tail too); about as
  // far off as each other (jiggling a few cm), the order never flips; one clearly nearer, it's on top
  if (other) { hush(); put(T, [SPOT.seen[0] - 0.25, SPOT.seen[1] - 0.8]); put(other, [SPOT.seen[0] + 0.25, SPOT.seen[1] + 0.2]); step(0.2);
    T.showLine('Pint of the usual, Ian.', 3, 0); other.showLine('He\'s burnt the sausages again, Ron.', 3, 0); step(0.8);
    const a = box(T.bubble), b2 = box(other.bubble), ro = (c) => c.bubble.renderOrder, tailsAfter = (c) => c.bubble.userData.tail.every(w => w.renderOrder > ro(c) && w.renderOrder < ro(c) + 0.003);
    out.rows.pair = { ops: [op(T), op(other)].map(v => +v.toFixed(2)), a: [a.x0, a.y0, a.x1, a.y1].map(Math.round), b: [b2.x0, b2.y0, b2.x1, b2.y1].map(Math.round), order: [ro(T), ro(other)].map(v => +v.toFixed(3)) };
    if (op(T) < 0.9 || op(other) < 0.9) out.bad.push(`${label}: two talking, a bubble didn't show (they may overlap now): ${JSON.stringify(out.rows.pair)}`);
    if (!(ro(T) > ro(other))) out.bad.push(`${label}: two talking, the nearer one's bubble isn't on top: ${JSON.stringify(out.rows.pair)}`);
    { const ea = RS.bubbleEl(T), eb = RS.bubbleEl(other), za = ea && +ea.style.zIndex, zb = eb && +eb.style.zIndex; out.rows.pair.pageZ = [za, zb];
      if (!ea || !eb || !(za > zb)) out.bad.push(`${label}: two talking, the nearer one's page bubble isn't on top: ${JSON.stringify(out.rows.pair)}`); }
    if (!tailsAfter(T) || !tailsAfter(other)) out.bad.push(`${label}: a bubble's tail isn't drawn straight after it`);
    // (about as far off: jiggling 5cm either way every frame, the order stays)
    put(T, [SPOT.seen[0] - 0.25, SPOT.seen[1] - 0.05]); put(other, [SPOT.seen[0] + 0.25, SPOT.seen[1]]); step(0.3); let flips = 0, was = ro(T) > ro(other);
    for (let i = 0; i < 24; i++) { put(T, [SPOT.seen[0] - 0.25, SPOT.seen[1] + (i % 2 ? 0.06 : -0.06)]); step(1 / 30); const now = ro(T) > ro(other); if (now !== was) flips++; was = now; }
    out.rows.pairFlips = flips; if (flips) out.bad.push(`${label}: two about as far off, their bubbles swapped over ${flips} times (flicker)`);
    put(T, [SPOT.seen[0] - 0.25, SPOT.seen[1] + 1]); put(other, [SPOT.seen[0] + 0.25, SPOT.seen[1] - 0.3]); step(0.3);
    if (!(ro(other) > ro(T))) out.bad.push(`${label}: the other one clearly nearer now, his bubble isn't on top: ${[ro(T), ro(other)]}`);
    other.bubble.visible = false; }
  else out.bad.push(`${label}: nobody else to talk alongside Tommy`);
  // 6. on his own, from near and far: always the same spot over his head, as the owner drew it over the 2.31.259 shot
  // (in the box's own heights: its bottom about one over his hair, the tail's tip about half), never floating up the
  // screen (2.31.259: 200px up on a long thin tail)
  { const B = RS.room.bounds, gaps = [];
    for (const d of [2, 3.3, 6, 10]) { const eye = [SPOT.seen[0], SPOT.seen[1] - d]; if (B && (eye[1] < B.z0 + 0.3 || eye[1] > B.z1 - 0.3)) { gaps.push({ d, skip: 'off the map' }); continue; }
      hush(); if (other) put(other, SPOT.hid); put(T, SPOT.seen); look(Math.PI, eye); step(0.3); const seen = pixelsOf(T); if (seen < 150) { gaps.push({ d, skip: 'not in view', seen }); continue; }
      T.showLine('Ian, these burgers are raw in the middle.', 3, 0); step(0.8);
      const r = box(T.bubble), [hx, hy] = px(topOf(T)), [tx, ty] = px(T.bubble.userData.tip), bh = r.y1 - r.y0;
      const g = { d, op: +op(T).toFixed(2), boxH: Math.round(bh), gap: Math.round(hy - r.y1), tip: Math.round(hy - ty), bottom: +((hy - r.y1) / bh).toFixed(2), tipK: +((hy - ty) / bh).toFixed(2), dx: Math.round((r.x0 + r.x1) / 2 - hx) }; gaps.push(g);
      if (g.op < 0.9) out.bad.push(`${label}: Tommy alone ${d}m away, his bubble didn't show: ${JSON.stringify(g)}`);
      else if (g.bottom < 0.7 || g.bottom > 1.1 || g.tipK < 0.3 || g.tipK > 0.6 || Math.abs(g.dx) > 0.1 * (r.x1 - r.x0)) out.bad.push(`${label}: Tommy alone ${d}m away, his bubble isn't at its spot over his head (the box's bottom ${g.bottom} of its height over it, the tail's tip ${g.tipK}; want about 0.85 and 0.45, as the owner drew): ${JSON.stringify(g)}`); }
    const k = gaps.filter(g => !g.skip && g.op >= 0.9).map(g => g.bottom);
    out.rows.hug = gaps; if (k.length < 3) out.bad.push(`${label}: couldn't see Tommy alone from 3 distances: ${JSON.stringify(gaps)}`);
    else if (Math.max(...k) - Math.min(...k) > 0.15) out.bad.push(`${label}: the bubble's spot over his head changes with distance: ${k.join(' ')}`);
    hush(); look(); step(0.3); }
  // 6b. THE HUD IS DRAWN OVER IT: a HUD panel (one of the game's, put right over it), then a banner on top of his bubble:
  // it stays where it was over him, still showing. The panel's over the page's bubble (the HUD's later on the page than
  // the bubbles' layer); under the banner (a 3D note) it's the sprite that's drawn, under the banner; and every 3D bit of
  // HUD (the banner, the attack card, the floating words, a headset's eat meter) is drawn after every sprite
  { hush(); put(T, SPOT.seen); look(); step(0.3); T.showLine('Ian, these burgers are raw in the middle.', 6, 0); step(0.8);
    const off = () => T.bubble.position.clone().sub(T.bubble.userData.head), p0 = off(), r = box(T.bubble), cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2, canvas = RS.renderer.domElement;
    const id = ['imp-alert', 'rp-note', 'ph-pop', 'pu'].find(i => !document.getElementById(i)), mm = id ? document.createElement('div') : null;      // (a panel the game knows as HUD, not shown in this mode)
    if (mm) { mm.id = id; mm.textContent = 'HUD PANEL'; mm.style.cssText = `position:fixed;left:${r.x0 + (r.x1 - r.x0) * 0.25}px;top:${r.y0}px;width:${(r.x1 - r.x0) * 0.5}px;height:${r.y1 - r.y0}px;background:rgba(20,20,40,.85);color:#fff;z-index:30;pointer-events:auto;display:block;visibility:visible;opacity:1;transform:none`.replace(/;/g, ' !important;') + ' !important'; document.body.appendChild(mm); }
    step(0.3);
    // (what's on top at the bubble's middle, the bubbles' layer made touchable for a moment to see it)
    const el = RS.bubbleEl(T), lay = document.getElementById('rs-bubbles'); if (lay) lay.style.pointerEvents = 'auto'; if (el) el.style.pointerEvents = 'auto';
    const stack = document.elementsFromPoint(cx, cy), at = (e) => e ? stack.findIndex(x => x === e || e.contains(x)) : -1, iP = at(mm), iB = at(el), iC = stack.indexOf(canvas);
    if (lay) lay.style.pointerEvents = ''; if (el) el.style.pointerEvents = '';
    out.rows.underPanel = { moved: +off().distanceTo(p0).toFixed(4), op: +op(T).toFixed(2), order: { panel: iP, bubble: iB, game: iC }, stack: stack.slice(0, 4).map(e => e.id || e.className || e.tagName) };
    if (out.rows.underPanel.moved > 0.01 || op(T) < 0.95) out.bad.push(`${label}: a HUD panel over his bubble moved or hid it: ${JSON.stringify(out.rows.underPanel)}`);
    if (!(iP >= 0 && iB > iP && iC > iB)) out.bad.push(`${label}: the HUD panel isn't drawn over the page's bubble, over the game: ${JSON.stringify(out.rows.underPanel)}`);
    if (mm) mm.remove();
    RS.showBanner('UNDER THE HUD', 'the bubble stays put'); step(0.5);
    const banner = RS.scene.children.find(o => o.isSprite && o.visible && o.renderOrder === 15), bn = RS.notes().find(n => n.k === 'banner'), b2 = box(T.bubble), over = bn && bn.x0 < b2.x1 && bn.x1 > b2.x0 && bn.y0 < b2.y1 && bn.y1 > b2.y0;
    const hud = [['banner', banner], ['attack card', RS.attackFx && RS.attackFx.card], ['floating words', RS.words && RS.words.pool[0]], ['eat meter', RS.player.wrist]].filter(h => h[1]);
    const most = Math.max(...[...ALL].filter(c => c.bubble).flatMap(c => [c.bubble.renderOrder, ...(c.bubble.userData.tail || []).map(w => w.renderOrder)]));
    out.rows.underBanner = { moved: +off().distanceTo(p0).toFixed(4), op: +op(T).toFixed(2), over: !!over, sprite: T.bubble.material.colorWrite, page: !!RS.bubbleEl(T), bubbleMost: +most.toFixed(3), hud: hud.map(h => h[0] + ' ' + h[1].renderOrder) };
    if (out.rows.underBanner.moved > 0.01 || op(T) < 0.95) out.bad.push(`${label}: a banner over his bubble moved or hid it: ${JSON.stringify(out.rows.underBanner)}`);
    if (!banner) out.bad.push(`${label}: couldn't find the banner`);
    if (over && (!T.bubble.material.colorWrite || RS.bubbleEl(T))) out.bad.push(`${label}: under the banner, his bubble's still the page's (drawn over the banner): ${JSON.stringify(out.rows.underBanner)}`);
    for (const [k, o] of hud) if (!(o.renderOrder > most)) out.bad.push(`${label}: the ${k} (renderOrder ${o.renderOrder}) isn't drawn over the speech bubbles (up to ${most})`);
    if (banner) banner.visible = false; hush(); step(0.6); }
  // 7. the picture: mipmapped, and never the condensed fonts
  { const t = T.bubbleTex, f = T.bubbleCanvas.getContext('2d').font; out.rows.tex = { mips: t.generateMipmaps, min: t.minFilter, font: f };
    if (!t.generateMipmaps || t.minFilter !== RS.THREE.LinearMipmapLinearFilter) out.bad.push(`${label}: the bubble's picture isn't mipmapped (it breaks up from far off)`);
    if (/Helvetica Neue|Impact/i.test(f)) out.bad.push(`${label}: the bubble's font (${f}) can come out as an iPhone's squashed Condensed Black`); }
  // (for the pictures: Tommy over the lawn, then behind the wall)
  hush(); put(T, SPOT.seen); if (other) put(other, SPOT.hid); step(0.2); T.showLine(LINE, 3, 0); step(0.6);
  return out;
};

export default async function () {
  const C = checker('bubblesight'), b = await launch();
  const report = (r) => { for (const [k, v] of Object.entries(r.rows)) console.log(`  ${r.label} ${k}: ${JSON.stringify(v)}`); for (const m of r.bad) C.ok(false, m); };
  try {
    // ---- an upright phone, then a computer: solo, stepped by hand
    const flat = async (view, label) => { if (!ONLY.includes(label)) return;
      const p = await newPage(b, view);
      try {
        await startGame(p, { place: 'garden', mode: 'roam' });
        await p.evaluate(() => { const bt = document.querySelector('#play-flat'); if (bt && bt.offsetParent) bt.click(); }); await sleep(1200);
        const r = await p.evaluate(SOLO, [SPOT, label]); report(r);
        if (SHOTS && label === 'phone') { await p.evaluate(() => RS.renderer.render(RS.scene, RS.player.camera)); await p.screenshot({ path: `${SHOTS}/bubble_over_speaker.png`, timeout: 120000 });
          // (close up, at the phone's 3 pixels a point: the page's bubble, then the same drawn as the game's sprite, as before)
          const clip = await p.evaluate(() => { const e = RS.bubbleEl(RS.tommy); if (!e) return null; const q = e.getBoundingClientRect(); return { x: Math.max(0, q.left - 16), y: Math.max(0, q.top - 16), width: Math.min(innerWidth, q.width + 32), height: q.height + 110 }; });
          if (clip) { await p.screenshot({ path: `${SHOTS}/bubble_closeup_dpr3.png`, clip, timeout: 120000 });
            await p.evaluate(() => { window.RS_BUBBLE_SPRITES = true; RS.sim(1 / 30, 1 / 30); RS.renderer.render(RS.scene, RS.player.camera); }); await p.screenshot({ path: `${SHOTS}/bubble_closeup_sprite_dpr3.png`, clip, timeout: 120000 });
            await p.evaluate(() => { window.RS_BUBBLE_SPRITES = false; RS.sim(1 / 30, 1 / 30); }); }
          await p.evaluate(([s]) => { const T = RS.tommy; T.rag.placeAt(s[0], s[1], 0); RS.sim(0.8, 1 / 30); RS.renderer.render(RS.scene, RS.player.camera); }, [SPOT.hid]); await p.screenshot({ path: `${SHOTS}/bubble_hidden_behind_wall.png`, timeout: 120000 });
          // (two talking, Tommy a metre nearer: the bubbles overlap, his on top)
          await p.evaluate(([s]) => { const T = RS.tommy, o = [...T.constructor.ALL].find(c => c !== T && c.bubble && c.rag && c.rag.mesh && !c.mpPuppet && !c.netDriven && c.showLine); if (!o) return;
            T.rag.placeAt(s[0] - 0.3, s[1] - 0.6, 0); o.rag.placeAt(s[0] + 0.3, s[1] + 0.4, 0); RS.sim(0.2, 1 / 30); T.showLine('Pint of the usual, Ian.', 4, 0); o.showLine('He\'s burnt the sausages again, Ron.', 4, 0); RS.sim(0.8, 1 / 30); RS.renderer.render(RS.scene, RS.player.camera); }, [SPOT.seen]);
          await p.screenshot({ path: `${SHOTS}/bubbles_overlap.png`, timeout: 120000 }); }
        C.ok(!p.errors.length, `${label}: page errors: ${p.errors.slice(0, 3).join(' | ')}`);
      } finally { await p.context().close(); }
    };
    await flat({ width: 390, height: 844, mobile: true, dsf: 3 }, 'phone');      // (an iPhone: 3 pixels a point)
    if (ONLY.includes('room')) await room(b, C);
    if (ONLY.includes('quest')) await quest(b, C);
    await flat({ width: 1280, height: 720 }, 'pc');
  } finally { await b.close(); }
  return C.fails;
}

// ---- a room on an upright phone: a fake player pinned in place types in the chat
async function room(b, C) {
  const host = await startRoomHost(), p = await newPage(b, { width: 390, height: 844, mobile: true });
  try {
    await p.addInitScript(() => { try { sessionStorage.setItem('rs_devmp_ok', '1'); } catch (e) {} });
    await p.goto(`http://game.local/index.html?devmp=1&relay=${encodeURIComponent(host.url)}`, { timeout: 240000 });
    await p.waitForFunction(() => { const m = window.ronnieMP; return m && m.net && m.net.players.size === 1 && [...m.net.players.values()].every(q => q.ready); }, null, { timeout: 120000 });
    await p.evaluate(() => document.getElementById('room-go').click()); await sleep(500);
    await p.evaluate(() => { document.querySelector('.scene[data-id="garden"]').click(); document.querySelector('.screen[data-s="place"] .bigbtn').click(); }); await sleep(600);
    for (let k = 0; k < 4 && !(await p.evaluate(() => { const f = document.querySelector('.flip[data-id="roam"]'); return !f || f.classList.contains('sel'); })); k++) { await p.evaluate(() => document.querySelector('.flip[data-id="roam"]').click()); await sleep(400); }
    await p.evaluate(() => { const n = document.querySelector('.screen.on[data-s="mode"] .bigbtn'); n && n.click(); }); await sleep(600);
    await p.evaluate(() => document.getElementById('go').click());
    await p.waitForFunction(() => { const st = document.getElementById('start'), g = window.RS && document.body.classList.contains('ready') && st && st.classList.contains('gone'); if (g) { const bt = document.querySelector('#play-flat'); if (bt && bt.offsetParent) bt.click(); } return g && !RS.player.menuLock; }, null, { timeout: 240000, polling: 700 });
    const got = await p.waitForFunction(() => [...RS.net.players.values()].some(q => q.avatar && !q.avatar.p.self && q.avatar.c && q.avatar.c.bubble), null, { timeout: 120000 }).then(() => true).catch(() => false);
    if (!got) { C.ok(false, 'room: the fake player never showed up in the game: ' + await p.evaluate(() => JSON.stringify({ n: RS.net.players.size, ps: [...RS.net.players.values()].map(q => ({ id: q.id, char: q.char, av: !!q.avatar, self: q.self })), bots: window.__fakes && window.__fakes.bots.length }))); return; }
    // (the fake player stands still where it's put; you on the lawn facing the house)
    const pin = (s) => p.evaluate(([s, e]) => { const bot = window.__fakes.bots[0]; bot.update = function (dt) { if (!this.ws || this.ws.readyState !== 1 || !this.id) return; this.pos = { x: s[0], z: s[1] }; this.yaw = 0; this.pose(dt, window.RS); };
      for (const c of RS.cast) { c.active = false; c.attacks = false; c.stayPut = true; }
      const P = RS.player; P.rig.position.set(e[0], 0, e[1]); P.rig.rotation.y = 0; P.flatYaw = Math.PI; P.flatPitch = -0.05; }, [s, SPOT.eye]);
    const measure = () => p.evaluate(() => { const P = RS.player, cam = P.camera, W = innerWidth, H = innerHeight, V = RS.THREE.Vector3, q = [...RS.net.players.values()].find(q => q.avatar && !q.avatar.p.self), a = q.avatar, s = a.c.bubble;
      const rect = (o, fw, fh) => { const p = o.getWorldPosition(new V()), v = p.clone().project(cam), d = Math.max(0.05, cam.getWorldPosition(new V()).distanceTo(p)), ppm = H / (2 * Math.tan(cam.fov * Math.PI / 360) * d), cx = (v.x + 1) / 2 * W, cy = (1 - v.y) / 2 * H;
        return [cx - o.scale.x * fw * ppm / 2, cy - o.scale.y * fh * ppm / 2, cx + o.scale.x * fw * ppm / 2, cy + o.scale.y * fh * ppm / 2].map(Math.round); };
      const u = s.userData; return { on: s.visible && !!u.on, op: +s.material.opacity.toFixed(2), sp: +(a.c.speakT || 0).toFixed(1), seen: u.seen, seeK: u.seeK, fit: u.fit, grp: !!(a.c.rag.group && a.c.rag.group.visible), style: a.c.bubbleStyle, text: a.c.bubbleText, bub: rect(s, 0.96, 0.91), tag: a.tag.visible ? rect(a.tag, 1, 1) : null, pos: [a.c.pos.x, a.c.pos.z].map(v => +v.toFixed(1)), notes: RS.notes().filter(n => !n.k.startsWith('speech')).map(n => n.k + ' ' + [n.x0, n.y0, n.x1, n.y1].map(Math.round).join(',')) }; });
    const chat = (t) => p.evaluate((t) => window.__fakes.bots[0].send({ t: 'chat', s: t }), t);
    await pin(SPOT.seen); await sleep(2500); await chat('come on lads, get the burgers on');
    const tl = []; let seen = null; for (let i = 0; i < 10; i++) { await sleep(200); const m = await measure(); tl.push([m.on ? 1 : 0, m.op, m.sp, m.seen ? 1 : 0, m.fit ? 1 : 0, m.grp ? 1 : 0].join('/')); if (m.on && m.op > 0.9) { seen = m; break; } }
    console.log('  room, on the lawn (on/opacity/time left/seen/fit/drawn): ' + tl.join(' ')); seen = seen || await measure(); console.log('  room, on the lawn: ' + JSON.stringify(seen));
    C.ok(seen.on && seen.op > 0.9 && seen.style === 'chat', `room: a player's chat didn't show as a bubble over them: ${JSON.stringify(seen)}`);
    C.ok(seen.tag && seen.bub[3] <= seen.tag[1] + 1, `room: the chat bubble covers the player's name tag: ${JSON.stringify(seen)}`);
    C.ok(seen.tag && seen.bub[0] < seen.tag[2] && seen.bub[2] > seen.tag[0], `room: the chat bubble isn't over the player's name tag: ${JSON.stringify(seen)}`);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/bubble_room_chat.png`, timeout: 120000 });
    await pin(SPOT.hid); for (let i = 0; i < 30; i++) { await sleep(300); const m = await measure(); if (Math.hypot(m.pos[0] - SPOT.hid[0], m.pos[1] - SPOT.hid[1]) < 0.3) break; }
    for (let i = 0; i < 40 && (await measure()).on; i++) await sleep(300);      // (the last line's bubble gone first)
    await chat('round the back, in the kitchen'); let mx = 0; const tl2 = []; for (let i = 0; i < 10; i++) { await sleep(200); const m = await measure(); tl2.push([m.on ? 1 : 0, m.op, m.seen ? 1 : 0, m.pos.join(',')].join('/')); if (m.on) mx = Math.max(mx, m.op); }
    console.log('  room, behind the wall: opacity up to ' + mx + ' (on/opacity/seen/where: ' + tl2.join(' ') + ')');
    C.ok(mx < 0.05, `room: a player's chat showed through the house wall (opacity up to ${mx})`);
    C.ok(!p.errors.length, 'room: page errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await p.context().close(); await host.close(); }
}

// ---- the Quest (IWER): the headset's own frames, real time
async function quest(b, C) {
  const p = await newPage(b, { width: 700, height: 500, xr: true });
  try {
    await p.goto('http://game.local/index.html?go=1&place=garden&mode=roam');
    await p.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 180000 });
    await p.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 120000 }).catch(() => {});
    await p.evaluate(() => { RS.renderer.xr.setFramebufferScaleFactor(0.2); });
    await p.evaluate(() => document.getElementById('enter-vr').click()).catch(() => {});
    const inVR = await p.waitForFunction(() => RS.renderer.xr.isPresenting, null, { timeout: 90000 }).then(() => true).catch(() => false);
    C.ok(inVR, 'Quest: never got into VR'); if (!inVR) return;
    await sleep(1500);
    const r = await p.evaluate(async ([SPOT]) => {
      const wait = (ms) => new Promise(r => setTimeout(r, ms)), P = RS.player, T = RS.tommy, ALL = T.constructor.ALL, V = RS.THREE.Vector3, out = { bad: [] };
      // (the headset's own frames: under load they come slowly, and the game's time with them)
      window.__f = 0; RS.onFrame.push(() => { window.__f++; }); const frames = async (n, each) => { const f0 = window.__f; for (let i = 0; i < 2000 && window.__f < f0 + n; i++) { await wait(20); if (each && each()) return; } };
      for (const c of RS.cast) { c.active = false; c.attacks = false; c.roamAct = null; c.stayPut = true; } RS.director.updateRoam = () => {};
      const other = [...ALL].find(c => c !== T && c.bubble && c.rag && c.rag.mesh && !c.mpPuppet && !c.netDriven && c.showLine);
      const put = (c, [x, z]) => { c.state = 'idle'; c.path = null; c.glide = null; c.activity = null; c.rag.placeAt(x, z, 0); };
      // (you on the lawn: the headset turned to face the house)
      P.rig.position.set(SPOT.eye[0], 0, SPOT.eye[1]); await wait(300);
      const f = new V(0, 0, -1).applyQuaternion(P.camera.getWorldQuaternion(new RS.THREE.Quaternion())); P.rig.rotation.y += Math.PI - Math.atan2(-f.x, -f.z); await wait(400);
      const eye = P.camera.getWorldPosition(new V()), fw = new V(0, 0, -1).applyQuaternion(P.camera.getWorldQuaternion(new RS.THREE.Quaternion())).setY(0).normalize(); out.eye = [eye.x, eye.z].map(v => +v.toFixed(1)); out.fw = [fw.x, fw.z].map(v => +v.toFixed(2));
      for (const c of ALL) if (c.bubble) { c.bubble.visible = false; c.speakT = 0; }
      put(T, SPOT.hid); if (other) put(other, [SPOT.hid[0] + 1.5, SPOT.hid[1]]); await wait(300);
      T.showLine('Doing a barbecue review for the channel.', 3, 0); let mx = 0; await frames(30, () => { mx = Math.max(mx, T.bubble.visible ? T.bubble.material.opacity : 0); });
      out.behind = +mx.toFixed(2); if (mx > 0.02) out.bad.push(`Quest: a bubble showed for Tommy behind the house wall (${mx.toFixed(2)})`);
      const at = [eye.x + fw.x * 3.2, eye.z + fw.z * 3.2]; put(T, at); await frames(60, () => T.bubble.material.opacity > 0.95);
      out.seen = +(T.bubble.visible ? T.bubble.material.opacity : 0).toFixed(2); out.tipOver = +(T.bubble.userData.tip.y - T.headTop(new V()).y).toFixed(2);
      if (out.seen < 0.9) out.bad.push(`Quest: Tommy in plain sight, his bubble didn't come up (${out.seen})`);
      out.tipK = +(out.tipOver / (T.bubble.scale.y * 0.91)).toFixed(2); if (!(out.tipK > 0.3 && out.tipK < 0.6)) out.bad.push(`Quest: the tail's tip isn't at its spot just over his head (${out.tipOver}m, ${out.tipK} of the box's height; want about 0.45)`);
      // (close up, 1.4m from your eyes (Date Night's date across the table): his bubble right over his head in an eye's view,
      // its tail's tip just over it, full size so its words read (it used to be a small one off to the side))
      { const ec0 = RS.renderer.xr.getCamera(), e0 = ec0.getWorldPosition(new V()); put(T, [e0.x + fw.x * 1.4, e0.z + fw.z * 1.4]); T.showLine('Pint of the usual, Ian.', 3, 0); await frames(40, () => T.bubble.material.opacity > 0.95); await frames(3);
        const ec = RS.renderer.xr.getCamera().cameras[0], pr = (v) => { const q = v.clone().project(ec); return [+q.x.toFixed(3), +q.y.toFixed(3)]; };
        out.near = { head: pr(T.headTop(new V())), tip: pr(T.bubble.userData.tip), bubble: pr(T.bubble.position), scale: +T.bubble.scale.x.toFixed(2) };
        if (Math.abs(out.near.tip[0] - out.near.head[0]) > 0.03 || out.near.tip[1] < out.near.head[1] || Math.abs(out.near.bubble[0] - out.near.head[0]) > 0.03 || out.near.bubble[1] < out.near.tip[1]) out.bad.push(`Quest: close up, his bubble isn't right over his head in your view, its tail's tip just over it: ${JSON.stringify(out.near)}`); }
      // (two talking, Tommy a metre nearer: they may overlap, his drawn on top)
      if (other) { const sd = new V(-fw.z, 0, fw.x); put(T, [at[0] - sd.x * 0.3 - fw.x * 0.5, at[1] - sd.z * 0.3 - fw.z * 0.5]); put(other, [at[0] + sd.x * 0.3 + fw.x * 0.5, at[1] + sd.z * 0.3 + fw.z * 0.5]);
        T.showLine('Pint of the usual, Ian.', 3, 0); other.showLine('He\'s burnt the sausages again, Ron.', 3, 0); await frames(60, () => T.bubble.material.opacity > 0.95 && other.bubble.material.opacity > 0.95); await frames(3);
        const ops = [T.bubble.material.opacity, other.bubble.material.opacity]; out.pair = { ops: ops.map(v => +v.toFixed(2)), order: [T.bubble.renderOrder, other.bubble.renderOrder].map(v => +v.toFixed(3)) };
        if (!(T.bubble.renderOrder > other.bubble.renderOrder)) out.bad.push(`Quest: two talking, the nearer one's bubble isn't on top: ${JSON.stringify(out.pair)}`);
        if (ops.some(v => v < 0.9)) out.bad.push(`Quest: two talking, a bubble didn't show: ${JSON.stringify(out.pair)}`); }
      return out; }, [SPOT]);
    console.log('  quest: ' + JSON.stringify({ ...r, bad: undefined }));
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/bubble_quest.png`, timeout: 120000 }).catch(() => {});      // (the two talking, as the headset shows them)
    for (const m of r.bad) C.ok(false, m);
    C.ok(!p.errors.length, 'Quest: page errors: ' + [...new Set(p.errors)].slice(0, 3).join(' | '));
  } finally { await p.context().close(); }
}
