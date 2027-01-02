// PICTURES NOBODY'S DRAWN YET HOLD NOTHING: every character's speech bubble (~1MB each), the attack card, the stage banner, the
// receipt, the bomb's panel and a headset's keyboard and emote wheel each had a full-size canvas from the moment the game loaded, though Search & Destroy at the pub draws
// hardly any of them (~14MB). Each is given its size the first time it's drawn on. Upright phone: in the match none of them holds
// a picture that's never been drawn; then each is put up, and has its full size, something in it, and is sent to the chip; and again after the
// game's changed and come back.
import { launch, newPage, startGame, checker, sleep } from './lib/game.mjs';
export default async function () {
  const C = checker('emptycanvas'), b = await launch();
  try { const p = await newPage(b, { width: 390, height: 844, mobile: true }); await startGame(p, { place: 'pub', mode: 'snd' }); await sleep(12000);
    const held = await p.evaluate(() => { const o = [], see = new Set(); for (const r of [RS.scene, RS.player.camera]) r.traverse(x => { for (const m of [].concat(x.material || [])) { const t = m.map; if (!t || see.has(t) || !(t.image instanceof HTMLCanvasElement)) continue; see.add(t); const { width: w, height: h } = t.image;
      if (w && !x.visible && [[1024, 420], [768, 315], [1024 * RS.tommy.bubbleK, 420 * RS.tommy.bubbleK], [1024, 384], [512, 900], [512, 512]].some(([a, c]) => a === w && c === h)) { const d = document.createElement('canvas'); d.width = d.height = 32; const g = d.getContext('2d'); g.drawImage(t.image, 0, 0, 32, 32); if (!g.getImageData(0, 0, 32, 32).data.some(v => v)) o.push(w + 'x' + h + ' ' + (x.name || x.type) + ' order ' + x.renderOrder + ' in ' + (x.parent && (x.parent.name || x.parent.type)) + ' ' + t.version); } } }); return o; });
    console.log('  emptycanvas: held, never drawn:', held.join(' ') || 'none'); C.ok(!held.length, `full-size canvases with nothing in them: ${held.join(', ')}`);
    const each = (tag) => p.evaluate((tag) => { RS.renderer.setAnimationLoop(null); const bad = [], look = (what, t, w, h) => { const im = t.image, d = document.createElement('canvas'); d.width = d.height = 32; const g = d.getContext('2d'); if (im.width !== w || im.height !== h) return bad.push(`${tag} ${what}: ${im.width}x${im.height}, not ${w}x${h}`);
        g.drawImage(im, 0, 0, 32, 32); if (!g.getImageData(0, 0, 32, 32).data.some(v => v)) bad.push(`${tag} ${what}: nothing drawn`); const gl = RS.renderer.getContext(); while (gl.getError()); RS.renderer.initTexture(t); const q = RS.renderer.properties.get(t); if (!q.__webglTexture || gl.getError()) bad.push(`${tag} ${what}: never got to the chip`); };
      RS.tommy.drawBubble('ALRIGHT THEN'); look('bubble', RS.tommy.bubbleTex, 1024 * RS.tommy.bubbleK, 420 * RS.tommy.bubbleK);
      RS.director.showReceipt([['ITEMS', '3']]); look('receipt', RS.director.rtex, 512, 900); RS.director.receipt.visible = false;
      RS.attackFx.showCard({ name: 'Ben', title: 'A TEST', sub: 'of the card', icon: '!' }); look('card', RS.attackFx.cardTex, 1024, 420);
      let bt = null; RS.scene.traverse(o => { if (o.isSprite && o.renderOrder === 15 && !bt) bt = o; }); RS.showBanner('A TEST', 'BANNER'); if (bt && bt.material.map.image.width) bad.push(tag + ': a full-size canvas for the banner: on a page it is js/band.js (the picture is the headset\'s)');
      const P = RS.director.snd && RS.director.snd.panel; if (P) { P.show({ draw: (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); } }); look('panel', P.tex, 512, 512); P.close(true); if (P.cv.width) bad.push('the panel kept its picture once closed'); } else if (tag === 'in the match') bad.push('no panel'); return bad; }, tag);
    for (const tag of ['in the match', 'after another game']) { const bad = await each(tag).catch(e => [e.message.slice(0, 300)]); C.ok(!bad.length, bad.join(' | ')); if (tag === 'in the match') await p.evaluate(() => { RS.newGame('roam'); for (let i = 0; i < 100; i++) RS.sim(1 / 30, 1 / 30); }); }
    C.ok(!p.errors.length, `page errors: ${[...new Set(p.errors)].slice(0, 3).join(' | ')}`); await p.context().close();
  } finally { await b.close(); }
  return C.fails;
}
