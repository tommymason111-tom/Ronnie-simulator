// A BLANK WHITE ROOM with nobody in it but Tommy: the game's own body, clothes and walking code, filmed with a camera of its own
import fs from 'fs'; import { launch, newPage, startGame, sleep } from '../../tests/lib/game.mjs';
export async function room({ W = 1080, H = 1350, layers = false, hands2 = false, before = null } = {}) {
  const b = await launch(), p = await newPage(b, { width: 390, height: 844, mobile: true }); p.on('pageerror', e => console.log('ERR', e.message)); if (process.env.SAY) p.on('console', m => console.log('SAY', m.text().slice(0, 200)));
  if (before) await before(p);      // (files swapped before the game loads: emotes/room.mjs)
  await p.addInitScript(([l, h]) => { try { if (h) sessionStorage.setItem('rs_tommyhands', '1'); sessionStorage.setItem('rs_rigall', '1'); if (l) sessionStorage.setItem('rs_tommylayers', '1'); } catch (e) {} }, [layers, hands2]);
  await startGame(p, { place: 'grid', mode: 'roam', dev: true });
  const ok = await p.evaluate(async ([W, H]) => { RS.renderer.setAnimationLoop(null); const T = RS.THREE, tom = RS.tommy, r = tom.rag, R = RS.renderer, nap = (t) => new Promise(q => setTimeout(q, t));
    for (let i = 0; i < 300 && !(r.modelLoaded && r.clips); i++) await nap(100); for (const c of RS.cast) if (c !== tom && c.rag) { c.active = false; c.rag.placeAt(60, 60, 0); }
    const L = 7; let cam = new T.PerspectiveCamera(28, W / H, 0.05, 60); cam.layers.set(L); const add = (o) => { o.traverse(q => q.layers.set(L)); RS.scene.add(o); return o; };
    const sun = add(new T.DirectionalLight(0xffffff, 2.2)); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2.4, bottom: -2, near: 0.1, far: 14 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; add(sun.target);
    add(new T.HemisphereLight(0xffffff, 0xe6e6ee, 2.0)); const fill = add(new T.DirectionalLight(0xffffff, 0.7)); add(fill.target);
    const floor = add(new T.Mesh(new T.PlaneGeometry(200, 200), new T.ShadowMaterial({ opacity: 0.22 }))); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; floor.position.y = 0.001;
    // (everything drawn that's his: whatever hangs off his body)
    const his = () => { const L0 = []; RS.scene.traverse(o => { if ((o.isMesh || o.isSkinnedMesh) && o.isSkinnedMesh && o.skeleton && o.skeleton.bones.some(q => window.__tb.has(q))) L0.push(o); }); return L0; };
    window.__tb = new Set(); const m0 = r.modelMesh || r.skinned || r.mesh; window.__m0 = m0 ? m0.name + m0.type : Object.keys(r).filter(k => r[k] && (r[k].isObject3D || r[k].isSkinnedMesh)).join(',');
    window.STU = { L, cam, sun, fill, floor, W, H, T, tom, r, his,
      shot(q = 0.92, type = 'image/jpeg') { const s = RS.scene, bg = s.background, f = s.fog, en = s.environment, ov = R.toneMapping, sz = R.getSize(new T.Vector2()), pr = R.getPixelRatio(); s.background = new T.Color(0xffffff); s.fog = null; s.environment = null; R.toneMapping = T.NoToneMapping; R.setPixelRatio(1); R.setSize(W, H, false); R.setRenderTarget(null); R.shadowMap.needsUpdate = true; if (window.__SH) R.shadowMap.enabled = true; R.render(s, STU.cam); const u = R.domElement.toDataURL(type, q); s.background = bg; s.fog = f; s.environment = en; R.toneMapping = ov; R.setPixelRatio(pr); R.setSize(sz.x, sz.y, false); return u; } };
    return { loaded: r.modelLoaded, clips: !!r.clips, m0: window.__m0, keys: Object.keys(r).filter(k => r[k] && r[k].isObject3D) }; }, [W, H]);
  return { b, p, ok, save: (f, u) => fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')) };
}
export { sleep };
