// Reference sheets for the guns and the S&D items (tools/weapons/studio.js does the drawing, from the game's own models):
//   node tools/weapons/sheet.mjs [ids...] (a gun's, or an item's: bomb, laptop) [--out DIR] [--docs] [--which views,parts,turn] [--no-game]
// The views sheet's bottom row is taken in the game itself (S&D at the pub, an upright phone): a bot holding the gun
// (js/tphold.js, how everyone else sees you hold it) from the front right and the front left, and the shop's
// showcase (js/sndshop.js); its first-person tile is the game's own view too. --no-game leaves those off.
// writes DIR/<id>_views.png and DIR/<id>_parts.png (default: ./sheets), and with --docs light WebP copies into
// docs/weapons/. Uses the tests' browser set-up (tests/lib/game.mjs: three.js from tests/node_modules).
import fs from 'fs';
import path from 'path';
import { launch, newPage, startGame, ROOT } from '../../tests/lib/game.mjs';

const args = process.argv.slice(2), docs = args.includes('--docs'), oi = args.indexOf('--out'), OUT = oi >= 0 ? args[oi + 1] : path.join(process.cwd(), 'sheets');
const wi = args.indexOf('--which'), WHICH = wi >= 0 ? args[wi + 1] : 'views,parts';
const ids = args.filter((a, i) => !a.startsWith('--') && (oi < 0 || i !== oi + 1) && (wi < 0 || i !== wi + 1)).flatMap(a => a.split(',')).filter(Boolean);
fs.mkdirSync(OUT, { recursive: true }); if (docs) fs.mkdirSync(path.join(ROOT, 'docs/weapons'), { recursive: true });
const b = await launch(), p = await newPage(b, { width: 1800, height: 1200 }); const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await p.goto('http://game.local/tools/weapons/studio.html'); await p.waitForFunction(() => window.studioReady, null, { timeout: 120000 });
const all = ids.length ? ids : await p.evaluate(async () => Object.keys((await import('/js/weapons/asset.js')).WPN));
// the game, for the in-game row: a live round, the bots held still, you at the top of the pub's beer garden
let game = null;
if (WHICH.includes('views') && !args.includes('--no-game')) {
  game = await newPage(b, { width: 390, height: 844, mobile: true }); await startGame(game, { place: 'pub', mode: 'snd' });
  await game.evaluate(() => { RS.renderer.setAnimationLoop(null); const s = RS.director.snd; s.startT = 0; s.botsFrozen = true;
    for (let i = 0; i < 200 && s.phase !== 'live'; i++) { RS.sim(1 / 30); if (s.phase === 'buy') { s.closePicker && s.closePicker(); s.H.ends = s.clock; } }
    s.respawnAt(0.05, 36.5, 0); for (let i = 0; i < 20; i++) RS.sim(1 / 30); });
}
// one gun in the game: a bot 3 m in front holding it, side-on to you, shot from two sides; then the shop's showcase
const inGame = (id) => game.evaluate(async (id) => {
  const s = RS.director.snd, TH = RS.THREE, R = RS.renderer, bid = [...s.bots.keys()][0], B = s.bots.get(bid), F = s.F.get(bid), pr = R.getPixelRatio();
  const c0 = (s.viewCam && s.viewCam()) || RS.player.camera; c0.updateMatrixWorld(true); const me = c0.getWorldPosition(new TH.Vector3()), f = c0.getWorldDirection(new TH.Vector3()); f.y = 0; f.normalize();
  B.x = me.x + f.x * 3; B.z = me.z + f.z * 3; B.yaw = Math.atan2(-f.z, f.x); B.pitch = 0; F.gun = B.gun = id; F.alive = true; F.hp = 100; for (let i = 0; i < 40; i++) RS.sim(1 / 30);
  const g = s.rGuns.get(bid); if (!g) return {}; g.updateMatrixWorld(true); const mid = new TH.Box3().setFromObject(g).getCenter(new TH.Vector3()), hd = s.headOf(bid, new TH.Vector3()); mid.lerp(hd, 0.35);
  const fw = new TH.Vector3(0, 0, -1).transformDirection(g.matrixWorld); fw.y = 0; fw.normalize(); const rt = new TH.Vector3(-fw.z, 0, fw.x);
  // (the round's title card is a sprite in the scene: not in these)
  const noCard = () => RS.scene.traverse(o => { const im = o.isSprite && o.material.map && o.material.map.image; if (im && im.width === 1024 && im.height === 384) o.visible = false; });
  R.setPixelRatio(1); R.setSize(600, 420, false);
  const shot = (side, fwd, up, d) => { const cam = new TH.PerspectiveCamera(32, 600 / 420, 0.05, 200); cam.position.copy(mid).addScaledVector(rt, side * d).addScaledVector(fw, fwd * d); cam.position.y += up; cam.lookAt(mid); noCard(); R.render(RS.scene, cam); return R.domElement.toDataURL('image/png'); };
  const held = shot(0.8, 0.75, 0.12, 1.9), held2 = shot(-0.85, 0.6, 0.12, 1.9);
  const { SHOP } = await import('/js/sndshop.js'); SHOP.open(); SHOP.show(id); SHOP.place({ x: 0, y: 0, w: 600, h: 420 }, { x: 10, y: 10, w: 580, h: 400 }, 600, 420, true); SHOP.zoomTo(1);
  for (let i = 0; i < 40; i++) SHOP.tick(0.1); SHOP.draw(R, false); const shop = R.domElement.toDataURL('image/png'); SHOP.close && SHOP.close();
  // your own view of it (your character's arms, js/fparms.js): the phone's bottom right, where the gun is
  R.setPixelRatio(1); R.setSize(390, 844, false); s.mine().hp = 1e6; s.loadGun(id); s.my.drawEnd = 0; for (let i = 0; i < 30; i++) RS.sim(1 / 30);
  noCard(); R.render(RS.scene, (s.viewCam && s.viewCam()) || RS.player.camera); const cv = document.createElement('canvas'); cv.width = 300; cv.height = 300; cv.getContext('2d').drawImage(R.domElement, 90, 470, 300, 300, 0, 0, 300, 300);
  const fp = cv.toDataURL('image/png'); R.setPixelRatio(pr); R.setSize(390, 844, false); return { held, held2, shop, fp }; }, id);
// an item in the game (js/weapons/items.js): THE VINDALOO planted in front of you up close, carried by a bot, being
// defused (the bot lying at the laptop), and in your own hands planting it (the phone's view, where it is)
const inGameItem = (id) => game.evaluate(async () => {
  const s = RS.director.snd, TH = RS.THREE, R = RS.renderer, bid = [...s.bots.keys()][0], B = s.bots.get(bid), F = s.F.get(bid), pr = R.getPixelRatio(), out = {};
  const noCard = () => RS.scene.traverse(o => { const im = o.isSprite && o.material.map && o.material.map.image; if (im && im.width === 1024 && im.height === 384) o.visible = false; });
  const c0 = (s.viewCam && s.viewCam()) || RS.player.camera; c0.updateMatrixWorld(true); const me = c0.getWorldPosition(new TH.Vector3()), f = c0.getWorldDirection(new TH.Vector3()); f.y = 0; f.normalize(); const rt = new TH.Vector3(-f.z, 0, f.x);
  const step = (n, fn) => { for (let i = 0; i < n; i++) { if (fn) fn(); RS.sim(1 / 30); } }, cam = new TH.PerspectiveCamera(32, 450 / 420, 0.03, 200);
  const shot = (pos, at) => { R.setPixelRatio(1); R.setSize(450, 420, false); cam.position.copy(pos); cam.lookAt(at); noCard(); R.render(RS.scene, cam); return R.domElement.toDataURL('image/png'); };
  s.H.ends = s.clock + 999; s.mine().hp = 1e6;
  // planted 1.4 m in front, its face to you (the beam of light up from it, as the game draws it)
  const P = [me.x + f.x * 1.4, me.z + f.z * 1.4]; s.bomb.st = 'planted'; s.bomb.id = null; s.bomb.p = P; s.bombAt = s.clock + 30; step(3); s.bombMesh.rotation.set(0, Math.atan2(-f.x, -f.z), 0); s.bombMesh.updateMatrixWorld(true);
  const bw = new TH.Box3().setFromObject(s.bombMesh).getCenter(new TH.Vector3()); out.planted = shot(bw.clone().addScaledVector(f, -0.75).addScaledVector(rt, 0.35).add(new TH.Vector3(0, 0.3, 0)), bw);
  // a bot 3 m in front carrying it, side-on (js/sndfx bombTick: at its hip), then lying at the laptop defusing it
  B.x = me.x + f.x * 3; B.z = me.z + f.z * 3; B.yaw = Math.atan2(-f.z, f.x); B.pitch = 0; F.alive = true; F.hp = 100; s.bomb.st = 'carried'; s.bomb.id = bid; step(40);
  s.bombMesh.updateMatrixWorld(true); const cb = s.bombMesh.getWorldPosition(new TH.Vector3()), hd = s.headOf(bid, new TH.Vector3()), mid = cb.clone().lerp(hd, 0.45);
  out.carried = shot(mid.clone().addScaledVector(rt, 0.9).addScaledVector(f, -1.5).add(new TH.Vector3(0, 0.1, 0)), mid);
  const fw = new TH.Vector3(Math.cos(B.yaw), 0, -Math.sin(B.yaw)); s.bomb.st = 'planted'; s.bomb.id = null; s.bomb.p = [B.x + fw.x * 1.0, B.z + fw.z * 1.0]; step(30, () => { F.acting = 'defuse'; F.actT = s.clock; });
  const L = s.laptops.find(l => l.visible), lp = L ? L.position.clone() : new TH.Vector3(B.x, 0, B.z), bp = new TH.Vector3(s.bomb.p[0], lp.y + 0.1, s.bomb.p[1]), dm = lp.clone().lerp(bp, 0.35);
  out.defuse = shot(dm.clone().addScaledVector(rt, -1.3).addScaledVector(f, -0.6).add(new TH.Vector3(0, 0.75, 0)), dm);
  if (L) out.near = shot(lp.clone().addScaledVector(rt, -0.45).addScaledVector(f, -0.35).add(new TH.Vector3(0, 0.42, 0)), lp.clone().add(new TH.Vector3(0, 0.08, 0)));
  F.acting = null; s.bomb.st = 'carried'; s.bomb.id = s.me; step(5);
  // planting it, in your own hands (the phone's view: the bomb low in the middle)
  R.setPixelRatio(1); R.setSize(390, 844, false); const endAct = s.endAct; s.endAct = () => {}; s.my.act = { k: 'plant', s: 'A', t0: s.clock, T: 3, x: me.x, z: me.z }; step(24);
  noCard(); R.render(RS.scene, c0); const cv = document.createElement('canvas'); cv.width = 450; cv.height = 420; cv.getContext('2d').drawImage(R.domElement, 20, 400, 370, 345, 0, 0, 450, 420); out.fp = cv.toDataURL('image/png');
  s.my.act = null; s.endAct = endAct; s.bomb.st = 'carried'; s.bomb.id = bid; step(5); R.setPixelRatio(pr); R.setSize(390, 844, false); return out; });
let itemShots = null;
for (const id of all) {
  const isItem = await p.evaluate(async (id) => !!(await import('/js/weapons/items.js')).ITEM[id], id);
  const shots = game ? (isItem ? (itemShots = itemShots || await inGameItem(id)) : await inGame(id)) : null;
  const r = await p.evaluate(([id, w, shots]) => window.sheet(id, w, shots), [id, WHICH, shots]);
  for (const k of Object.keys(r)) { const buf = Buffer.from(r[k].split(',')[1], 'base64'); fs.writeFileSync(path.join(OUT, `${id}_${k}.png`), buf); }
  if (docs) { const w = await p.evaluate(async (r) => { const out = {}; for (const k of Object.keys(r)) { const im = new Image(); im.src = r[k]; await im.decode(); const c = document.createElement('canvas'); c.width = 1440; c.height = Math.round(1440 * im.height / im.width); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); out[k] = c.toDataURL('image/webp', 0.82); } return out; }, r);
    for (const k of Object.keys(w)) fs.writeFileSync(path.join(ROOT, 'docs/weapons', `${id}_${k}.webp`), Buffer.from(w[k].split(',')[1], 'base64')); }
  console.log('sheet', id);
}
if (errs.length) console.log('page errors:', [...new Set(errs)].slice(0, 5).join(' | '));
await b.close();
