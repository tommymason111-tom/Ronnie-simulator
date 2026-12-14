// HEADS AND CHESTS, AS THE GAME DRAWS THEM: every rigged character loaded in the game, standing, shot straight on from
// head to chest with the game's own renderer. SHOTS=dir (default results/heads): <who>_head.jpg each.
import fs from 'fs';
import path from 'path';
import { launch, newPage, startGame, checker } from './lib/game.mjs';

const SQUAD_SRC = fs.readFileSync(new URL('../js/squad.js', import.meta.url), 'utf8');
const RIGGED = [...SQUAD_SRC.matchAll(/^\s{2}(\w+): \{/gm)].map(m => m[1]).filter(w => new RegExp(`assets/squad/${w}_rig\\.glb`).test(SQUAD_SRC));

export default async function () {
  const C = checker('headsheet'), SHOTS = process.env.SHOTS || path.join(path.dirname(new URL(import.meta.url).pathname), 'results', 'heads');
  fs.mkdirSync(SHOTS, { recursive: true });
  const WHO = process.env.HEAD_WHO ? process.env.HEAD_WHO.split(',') : RIGGED;
  const b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    // (HEAD_PHONE=1: as an iPhone, so the phone's own pictures (1024, packed) are what's drawn)
    if (process.env.HEAD_PHONE) await p.addInitScript((ua) => { Object.defineProperty(Navigator.prototype, 'userAgent', { get: () => ua }); }, 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1');
    await startGame(p, { place: 'grid', mode: 'roam', dev: true });
    for (const who of WHO) {
      const r = await p.evaluate(async (who) => {
        RS.renderer.setAnimationLoop(null);
        const T = RS.THREE, P = RS.player;
        const at = P.head.clone().add(new T.Vector3(P.fwd.x, 0, P.fwd.z).normalize().multiplyScalar(3)); at.y = 0;
        const av = RS.net.makeAvatar({ id: 'hs_' + who, name: who, char: who });
        const pose = { t: 'p', c: who, h: [at.x, 1.62, at.z], q: [0, 0, 0, 1], l: [at.x + 0.25, 1, at.z], rh: [at.x - 0.25, 1.0, at.z], s: 1, st: 0, flat: 1 };
        for (let i = 0; i < 200 && !(av.c && av.c.rag && av.c.rag.mesh && av.c.rag.rig); i++) { await new Promise(res => setTimeout(res, 100)); RS.sim(1 / 30); av.update(1 / 30, pose); }
        for (let i = 0; i < 30; i++) { RS.sim(1 / 30); av.update(1 / 30, pose); }
        const rag = av.c && av.c.rag; if (!rag || !rag.mesh) return { err: 'no body' };
        RS.scene.updateMatrixWorld(true);
        const head = rag.pos('head', new T.Vector3()), chest = rag.pos('chest', new T.Vector3());
        const fwd = new T.Vector3(Math.sin(rag.yaw), 0, Math.cos(rag.yaw));
        // (framed from the top of the head to the chest: the head's middle a little above the frame's)
        const c = head.clone().lerp(chest, 0.38);
        const hidden = []; RS.scene.traverse(o => { if ((o.isMesh || o.isSprite || o.isPoints || o.isLine || o.isInstancedMesh) && o.visible && !(av.c.group && isIn(o, av.c.group)) && o !== rag.mesh) { hidden.push(o); o.visible = false; } });
        function isIn(o, g) { for (let x = o; x; x = x.parent) if (x === g) return true; return false; }
        if (av.tag) av.tag.visible = false;
        const cam = new T.PerspectiveCamera(30, 0.8, 0.01, 10); cam.position.copy(c).addScaledVector(fwd, 1.25); cam.lookAt(c); cam.updateMatrixWorld();
        RS.renderer.setSize(400, 500, false); RS.renderer.setClearColor(0x2a3440, 1); RS.renderer.render(RS.scene, cam);
        const img = RS.renderer.domElement.toDataURL('image/jpeg', 0.9);
        for (const o of hidden) o.visible = true;
        try { av.dispose && av.dispose(); } catch (e) {}
        return { img };
      }, who);
      if (r.err) { C.ok(false, `${who}: ${r.err}`); continue; }
      fs.writeFileSync(path.join(SHOTS, `${who}_head.jpg`), Buffer.from(r.img.split(',')[1], 'base64'));
      console.log('  ' + who);
    }
  } finally { await b.close(); }
  return C.fails;
}
