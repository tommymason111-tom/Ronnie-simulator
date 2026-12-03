import fs from 'fs';
import { launch, newPage, startGame } from './lib/game.mjs';
const [place, mode, name, cams] = [process.env.PLACE || 'shop', process.env.MODE || 'roam', process.env.NAME || 'wx', JSON.parse(process.env.CAMS || '[[5,1.7,24,5,1.5,10]]')];
const b = await launch(); const p = await newPage(b, { width: 390, height: 844, mobile: true });
await startGame(p, { place, mode, dev: false, extra: process.env.EXTRA || '&wx=rain&tod=0.9' });
await p.evaluate(() => { RS.renderer.setAnimationLoop(null); RS.sim(2, 1 / 30); });
let i = 0;
for (const c of cams) {
  const url = await p.evaluate((c) => { const T = RS.THREE, cam = new T.PerspectiveCamera(60, 390 / 844, 0.1, 500); cam.position.set(c[0], c[1], c[2]); cam.lookAt(c[3], c[4], c[5]); cam.updateMatrixWorld(true);
    RS.sim(0.5, 1 / 30); RS.renderer.render(RS.scene, cam); return RS.renderer.domElement.toDataURL('image/jpeg', 0.85); }, c);
  fs.writeFileSync(`${process.env.OUT}/${name}${i++}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
}
console.log('errors', p.errors.slice(0, 3));
await b.close();
