// LIDL BAGS (bagopen.js): pick one up and it comes up into the middle of your view, the handles part, it tips towards
// you with what's in it showing, the food comes out, then the bag's gone: the hand's empty and THROW is never offered
// (pressing it does nothing to the bag). On a phone held upright, in the headset (it comes up in front of it) and on a
// computer. The card that says what was in it fits the screen. (In a room: sweepmp.test.mjs, the other player sees it
// open and it's gone for them too.)
import { launch, newPage, startGame, checker } from './lib/game.mjs';

// open one, stepping the game by hand; reports what happened along the way
async function openOne(p, { vr = false } = {}) {
  return p.evaluate(async (vr) => {
    const T = RS.THREE, P = RS.player, items = RS.items; RS.renderer.setAnimationLoop(null);
    for (let i = 0; i < 10; i++) RS.sim(1 / 30);
    const h = vr ? P.hands.find(x => x.tracked) || P.hands[0] : P.flatHolder, before = new Set(items.items);
    const at = vr ? h.pos.clone() : P.head.clone().addScaledVector(P.fwd, 0.7).add(new T.Vector3(0, -0.45, 0));
    const bag = items.spawn('lidlbag', at); bag.spawnScale = 1; bag.obj.scale.setScalar(1); bag.resting = true;
    RS.sim(1 / 30);
    if (vr) { bag.pos.copy(h.pos); P.grab(h); } else P.flatGrab(bag);      // (picked up the way a tap or a grip does)
    const thr = document.getElementById('btn-throw');
    const offered = () => { if (!thr) return false; const cs = getComputedStyle(thr); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05 && !thr.classList.contains('off') && !!thr.getClientRects().length; };
    const out = { offered: 0, inHand: 0, thrown: 0, handles: 0, mid: null, kinds: null, frames: 0 };
    for (let i = 0; i < 110; i++) {
      RS.sim(1 / 30); out.frames++;
      if (offered()) out.offered++;
      if (h.held === bag) out.inHand++;
      if (i === 30) { if (vr) P.release(h); else P.flatThrow(); }      // (THROW pressed, or the grip let go, while it's open: nothing happens to it)
      if (bag.thrownByPlayer || bag.vel.lengthSq() > 0.01) out.thrown++;
      const m = RS.bagOpen.mine;
      if (m) { out.kinds = m.kinds.slice(); out.handles = Math.max(out.handles, Math.abs(m.model.handles[0].rotation.x));
        if (i === 44) {      // (~1.5 s in: tipped towards you, the food in it showing)
          const R = m.model.root; R.updateMatrixWorld(true); const c = new T.Vector3().setFromMatrixPosition(R.matrixWorld), cam = P.camera.getWorldPosition(new T.Vector3());
          const v = c.clone().project(P.camera), dir = c.clone().sub(cam), fwd = P.camera.getWorldDirection(new T.Vector3());
          out.mid = { x: +((v.x + 1) / 2).toFixed(2), y: +((1 - v.y) / 2).toFixed(2), dist: +dir.length().toFixed(2), facing: +dir.normalize().dot(fwd).toFixed(2), showing: m.model.inside.filter(g => g.visible).length, hidden: !bag.obj.visible, onTop: R.visible };
          if (window.__bagShot) { RS.renderer.render(RS.scene, P.camera); out.shot = RS.renderer.domElement.toDataURL('image/png'); }
        } }
    }
    const fresh = items.items.filter(it => !before.has(it) && !it.dead && out.kinds && out.kinds.includes(it.type));
    await new Promise(r => setTimeout(r, 1000));      // (the card's come in: measured at its full size)
    const el = document.getElementById('bagreveal'), box = el && el.querySelector('.bagbox'), r = box && box.getBoundingClientRect();
    const clipped = el ? [...el.querySelectorAll('.bf, .bf i, .bagtitle')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent) : [];
    const offEdge = el ? [...el.querySelectorAll('.bf, .bagtitle')].filter(e => { const q = e.getBoundingClientRect(); return q.left < 0 || q.right > innerWidth || q.top < 0 || q.bottom > innerHeight; }).map(e => e.textContent) : [];
    return { ...out, dead: bag.dead, handEmpty: !h.held && !P.carried.length, busy: RS.bagOpen.busy || !!P.busyHands, out: fresh.length, last: RS.bagOpen.last,
      card: el ? { show: el.classList.contains('show'), chips: el.querySelectorAll('.bf').length, r: r && [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)], W: innerWidth, H: innerHeight, clipped, offEdge } : null };
  }, vr);
}

function judge(C, tag, r, { flat = true } = {}) {
  C.ok(r.kinds && r.kinds.length >= 2, `${tag}: the bag never opened: ${JSON.stringify(r)}`);
  C.ok(r.handles > 1.0, `${tag}: the handles didn't part (${r.handles})`);
  C.ok(r.mid && r.mid.showing === (r.kinds || []).length && r.mid.hidden, `${tag}: the food in it wasn't showing as it tipped towards you: ${JSON.stringify(r.mid)}`);
  if (flat) C.ok(r.mid && r.mid.x > 0.3 && r.mid.x < 0.7 && r.mid.y > 0.3 && r.mid.y < 0.72, `${tag}: it wasn't held up in the middle of the screen: ${JSON.stringify(r.mid)}`);
  else C.ok(r.mid && r.mid.dist > 0.25 && r.mid.dist < 0.7 && r.mid.facing > 0.75, `${tag}: it didn't come up in front of the headset: ${JSON.stringify(r.mid)}`);
  C.ok(r.out === (r.kinds || []).length, `${tag}: what was in it didn't come out (${r.out} of ${(r.kinds || []).length})`);
  C.ok(r.dead && r.handEmpty && !r.busy, `${tag}: the bag's still about once it's open (dead ${r.dead}, hand empty ${r.handEmpty}, busy ${r.busy})`);
  C.ok(r.inHand === 0 && r.thrown === 0, `${tag}: the bag sat in the hand or flew (${r.inHand} frames in the hand, ${r.thrown} moving)`);
  C.ok(r.offered === 0, `${tag}: THROW was offered for the bag (${r.offered} frames)`);
}

export default async function () {
  const C = checker('bagopen'), b = await launch();
  try {
    // 1. a phone held upright
    { const p = await newPage(b, { width: 390, height: 844, mobile: true });
      await startGame(p, { place: 'shop', mode: 'roam' });
      if (process.env.BAG_SHOT) await p.evaluate(() => { window.__bagShot = true; });
      const r = await openOne(p);
      console.log('  phone ' + JSON.stringify({ ...r, shot: undefined }));
      judge(C, 'phone', r);
      const c = r.card; C.ok(c && c.show && c.chips === (r.kinds || []).length, `phone: the card saying what was in it didn't show: ${JSON.stringify(c)}`);
      C.ok(c && c.r && c.r[0] >= 0 && c.r[2] <= c.W && c.r[1] >= 0 && c.r[3] <= c.H && !c.clipped.length && !c.offEdge.length && c.r[2] - c.r[0] > 150, `phone: the card doesn't fit the screen: ${JSON.stringify(c)}`);
      if (r.shot) { const fs = await import('fs'); fs.writeFileSync(process.env.BAG_SHOT, Buffer.from(r.shot.split(',')[1], 'base64')); }
      C.ok(!p.errors.length, 'phone: ' + p.errors.slice(0, 3).join(' | '));
      await p.close(); }
    // 2. the headset (it comes up in front of it, and letting go of the grip doesn't drop it)
    { const q = await newPage(b, { width: 700, height: 500, xr: true });
      await q.goto('http://game.local/index.html?go=1&place=shop&mode=roam', { timeout: 180000 });
      await q.waitForFunction(() => window.RS && document.body.classList.contains('ready'), null, { timeout: 180000 });
      await q.waitForFunction(() => !document.querySelector('#loadscreen.on'), null, { timeout: 120000 }).catch(() => {});
      await q.evaluate(() => { const r = document.querySelector('.screen[data-s="intro"].on #intro-ready'); if (r) r.click(); RS.renderer.xr.setFramebufferScaleFactor(0.12); document.getElementById('enter-vr').click(); });
      await q.waitForFunction(() => RS.renderer.xr.isPresenting && RS.player.hands.some(h => h.tracked), null, { timeout: 60000 });
      const r = await openOne(q, { vr: true });
      console.log('  headset ' + JSON.stringify(r));
      judge(C, 'headset', r, { flat: false });
      C.ok(!q.errors.length, 'headset: ' + q.errors.slice(0, 3).join(' | '));
      await q.close(); }
    // 3. a computer
    { const p = await newPage(b, { width: 1280, height: 720 });
      await startGame(p, { place: 'shop', mode: 'roam' });
      const r = await openOne(p);
      console.log('  computer ' + JSON.stringify(r));
      judge(C, 'computer', r);
      const c = r.card; C.ok(c && c.show && c.r && c.r[0] >= 0 && c.r[2] <= c.W && !c.clipped.length && !c.offEdge.length, `computer: the card didn't show or doesn't fit: ${JSON.stringify(c)}`);
      C.ok(!p.errors.length, 'computer: ' + p.errors.slice(0, 3).join(' | '));
      await p.close(); }
  } finally { await b.close(); }
  return C.fails;
}
