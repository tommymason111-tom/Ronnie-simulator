// SPEECH BUBBLES RIGHT OVER THE HEAD: the tail's tip, found in the picture itself (drawn with and without the bubble),
// is within a few pixels of the top of the head as it's drawn, and just above it, for several characters, near and far,
// sat down and drawn bigger (a player's stage). The bubble used to sit by the head's middle, not its top, its tail off to
// the left, and never moved with a bigger body; on a phone that isn't the host, everyone's anchor stayed where it was
// first put (netUpdate never moved it). On a phone held upright (390x844).
import { launch, newPage, startGame, checker } from './lib/game.mjs';

export default async function () {
  const C = checker('bubbles'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'pub', mode: 'runpub1' });      // (Run the Pub: as seats.test.mjs, where sitting people down is known to work)
    const r = await p.evaluate(() => {
      RS.renderer.setAnimationLoop(null);
      window.RS_BUBBLE_SPRITES = true;      // (the sprites themselves, measured in the game's own pixels: on a screen the page draws them, bubbledom.js)
      RS.sim(12, 1 / 30);      // (Tommy's opening briefing is over: a bubble somebody's speaking in is kept by bubblesight.js, not by this test)
      const T = RS.THREE, W = innerWidth, H = innerHeight, out = { rows: [], bad: [] };
      const who = RS.cast.filter(c => c.rag && c.rag.mesh && c.bubble && c !== RS.tommy && c.def).slice(0, 2); if (RS.tommy && RS.tommy.rag.mesh) who.unshift(RS.tommy);
      const cam = new T.PerspectiveCamera(70, W / H, 0.05, 200), cv = document.createElement('canvas'); cv.width = RS.renderer.domElement.width; cv.height = RS.renderer.domElement.height;
      const g = cv.getContext('2d', { willReadFrequently: true }), dpr = cv.width / W;
      const grab = () => { RS.renderer.render(RS.scene, cam); g.clearRect(0, 0, cv.width, cv.height); g.drawImage(RS.renderer.domElement, 0, 0); return g.getImageData(0, 0, cv.width, cv.height).data; };
      // (the top of the head as it's drawn, worked out here: the head's middle, up by its reach to the crown, moved with the body when drawn bigger)
      const topOf = (c) => { const R = c.rag, v = R.pos('head', new T.Vector3()); v.y += R.tip('head', new T.Vector3()).distanceTo(v); return R.drawn ? R.drawn(v) : v; };
      const seat = (RS.room.seats || []).find(q => q.x > -9 && q.x < 5 && q.z > -8 && q.z < 7) || (RS.room.seats || [])[0];      // (a chair on the pub floor)
      const check1 = (c, label, dist, from) => {
        for (const o of RS.cast) if (o.bubble) o.bubble.visible = false;
        if (!c.bubble.userData.text || !c.bubbleCanvas.width) { c.drawBubble('Alright? Pint of the usual.'); c.bubble.userData.text = 1; }      // (drawn again if it's let go of its picture since: character.js bubbleRest)
        const top = topOf(c);
        c.bubble.userData.head.copy(top); c.bubble.position.copy(top); c.bubble.updateMatrixWorld();      // (as character.js update leaves it: the picture is only drawn if its last spot is in view)
        cam.position.set(top.x + from.x * dist, 1.6, top.z + from.z * dist); cam.lookAt(top.x, top.y + 0.25 * Math.min(1, dist / 3), top.z); cam.updateMatrixWorld();
        const u = c.bubble.userData; u.fovT = Math.tan(cam.fov * Math.PI / 360); c.bubble.material.opacity = 1;
        c.bubble.visible = true; const A = grab(); c.bubble.visible = false; const B = grab();
        // the bubble's lowest pixels: the tail's tip
        let ty = -1, sx = 0, n = 0;
        for (let y = cv.height - 1; y >= 0 && ty < 0; y--) for (let x = 0; x < cv.width; x++) { const i = (y * cv.width + x) * 4; if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 60) { ty = y; } }
        if (ty < 0) return 'blind';      // (a wall between: the caller tries another side)
        for (let y = ty; y > ty - 3 * dpr; y--) for (let x = 0; x < cv.width; x++) { const i = (y * cv.width + x) * 4; if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 60) { sx += x; n++; } }
        const tipX = sx / n / dpr, tipY = ty / dpr, hp = top.clone().project(cam), hx = (hp.x + 1) / 2 * W, hy = (1 - hp.y) / 2 * H;
        // (the tip about half the box's height over the head, as the owner drew it (2.31.262): at most 0.9 of its height)
        const bh = c.bubble.scale.y * 0.91 * H / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.position.distanceTo(c.bubble.position));
        const row = { label, dist, dx: +(tipX - hx).toFixed(1), gap: +(hy - tipY).toFixed(1), boxH: Math.round(bh) }; out.rows.push(row);
        if (Math.abs(row.dx) > 4) out.bad.push(`${label} at ${dist}m: tail ${row.dx}px off the middle of the head`);
        if (row.gap < 0 || row.gap > 0.9 * bh) out.bad.push(`${label} at ${dist}m: tail tip ${row.gap}px above the top of the head (want 0 to ${Math.round(0.9 * bh)}, 0.9 of the box's height)`);
      };
      // (from a side with a clear view: a speaker beside the bar or a wall is behind it from some sides, and where Tommy starts varies, so the walls come and go)
      const check = (c, label, dist, from) => { for (let k = 0; k < 8; k++) { if (check1(c, label, dist, from.clone().applyAxisAngle(new T.Vector3(0, 1, 0), k * Math.PI / 4)) !== 'blind') return; } out.bad.push(`${label}: no bubble drawn`); };
      const step = (n) => { for (let i = 0; i < n; i++) RS.sim(1 / 30); };
      const ways = [new T.Vector3(1, 0, 0), new T.Vector3(0, 0, 1), new T.Vector3(-0.7, 0, -0.7)];
      // (everyone held still: no roaming, no jobs, no attacks; you out of the way)
      RS.director.updateRoam = () => {}; if (RS.director.runpub) RS.director.runpub.update = () => {}; RS.director.updateTills = () => {}; RS.player.rig.position.set(RS.room.bounds.x0 + 0.5, 0, RS.room.bounds.z0 + 0.5);
      for (const c of RS.cast.concat(RS.tommy ? [RS.tommy] : [])) { c.speakT = 0; c.voicePending = false; }      // (Tommy's opening line is still being said on some runs: a bubble somebody's speaking in is kept by bubblesight.js, not by this test)
      for (const c of RS.cast) { c.active = false; c.attacks = false; c.roamAct = null; c.tillJob = null; c.rpJob = null; c.stayPut = true; }
      who.forEach((c, j) => { for (const d of [2, 5, 10, 18]) check(c, c.id || c.name || 'someone', d, ways[j % 3]); });
      // sat down (a pub seat)
      if (seat) { const c = who.find(o => typeof o.sitPose === "function") || who[0], stood = topOf(c).y; c.state = 'idle'; c.glide = null; c.path = null; c.activity = null; c.clip = null; c.seated = true; c.faceYaw = seat.yaw; c.lookOverride = 0; c.rag.placeAt(seat.x, seat.z, seat.yaw); c._seat = null; step(150);
        const sat = topOf(c).y, hip = c.rag.pos('pelvis', new T.Vector3()).y; out.sat = [c.id, +stood.toFixed(2), +sat.toFixed(2), +hip.toFixed(2), seat.h ?? null]; if (stood - sat < 0.12) out.bad.push(`head top ${stood.toFixed(2)}m standing, ${sat.toFixed(2)}m seated: not sat down?`);
        for (const d of [2, 6, 12]) check(c, (c.id || 'someone') + ' seated', d, new T.Vector3(Math.sin(seat.yaw), 0, Math.cos(seat.yaw))); c.seated = false; }
      else out.bad.push('no seat to sit on');
      // drawn bigger (a player's stage: taller and wider)
      { const c = who[1] || who[0]; c.rag.bulk = { w: 1.5, h: 1.3 }; step(3);
        for (const d of [3, 9, 16]) check(c, (c.id || 'someone') + ' stage-sized', d, ways[1]); c.rag.bulk = null; step(2); }
      return out;
    });
    console.log('  seated: who, head top standing, seated, hips, seat height: ' + JSON.stringify(r.sat));
    for (const x of r.rows) console.log(`  ${x.label} ${x.dist}m: tail ${x.dx}px across, ${x.gap}px above the head`);
    C.ok(r.rows.length >= 15, `too few bubbles checked (${r.rows.length})`);
    for (const m of r.bad) C.ok(false, m);
    // a bubble nobody's speaking in lets go of its picture after a while (character.js bubbleRest), and the next line is
    // drawn exactly as it would have been (2.31.225)
    const rr = await p.evaluate(() => { const c = RS.cast.find(x => x.bubbleCanvas && !x.netDriven), cv = c.bubbleCanvas;
      const hash = () => { const d = new Uint32Array(cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data.buffer); let h = 2166136261 >>> 0; for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 16777619) >>> 0; return cv.width + 'x' + cv.height + ':' + h; };
      c.drawBubble('First line, to warm it up'); c.drawBubble('Same again, mate'); const kept = hash();
      c.speakT = 0; c.bubble.visible = false; c.bubbleRest(1); const early = cv.width; c.bubbleRest(5); const freed = cv.width === 0;
      c.drawBubble('Same again, mate'); return { kept, again: hash(), early, freed }; });
    C.ok(rr.early > 0 && rr.freed, `an idle bubble's picture wasn't let go (or went too soon): ${JSON.stringify(rr)}`);
    C.ok(rr.kept === rr.again, `a bubble drawn after its picture was let go looks different: ${rr.kept} vs ${rr.again}`);
    C.ok(!p.errors.length, 'errors: ' + p.errors.slice(0, 3).join(' | '));
    await p.context().close();
  } finally { await b.close(); }
  return C.fails;
}
