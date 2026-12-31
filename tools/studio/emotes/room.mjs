// The white room with TOMMY'S NEW BODY in the game's own page: the game's emotes, props, holds and joint limits run on a stand-in made
// from the new body (body.py), and the new body itself is drawn, moved by the stand-in's bones (page.js). Nothing in the game changes: the files are swapped here, in this page only.
import fs from 'fs'; import path from 'path'; import { room } from '../lib.mjs';
const HERE = import.meta.dirname, ROOT = path.resolve(HERE, '../../..'), read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const swap = (s, a, b, what) => { if (typeof a === 'string' ? !s.includes(a) : !a.test(s)) throw new Error('emotes/room.mjs: the game has changed: ' + what); return s.replace(a, b); };
export async function emoteRoom(dir, o = {}) {
  const J = JSON.parse(fs.readFileSync(dir + '/body.json', 'utf8')), js = 'application/javascript', glb = 'model/gltf-binary';
  const R = await room({ ...o, before: async (p) => {
    const put = (re, f) => p.route(re, (r) => { const x = f(); return x ? r.fulfill({ body: x[0], contentType: x[1] }) : r.fulfill({ status: 404, body: '' }); });
    await p.addInitScript(() => { try { sessionStorage.setItem('rs_handmesh', '0'); } catch (e) {} });      // (his hands are made already)
    await put(/\/assets\/squad\/tommy_rig\.glb/, () => [fs.readFileSync(dir + '/game.glb'), glb]); await put(/\/assets\/squad\/tommy_rig\.(hands2?|prep)/, () => null); await put(/\/__body\.glb/, () => [fs.readFileSync(dir + '/body.glb'), glb]);
    await put(/\/js\/tommy\.js/, () => [swap(read('js/tommy.js'), /bind: \{ sh: .*?headZ[^}]*\}/, () => 'bind: ' + JSON.stringify({ ...J.bind, girdle: 1, rest: { uArmOut: 7, uArmFwd: 3, elbow: 15, palmBack: 12 } }), 'TOMMY_DEF.rig.bind'), js]);
    await put(/\/js\/rig\.js/, () => [swap(read('js/rig.js'), 'A = handsOf(', "A = rig.who === 'tommy' && globalThis.__HANDS ? globalThis.__HANDS(geo, rig) : handsOf(", 'bindDigits') + '\nglobalThis.__rig = { rebindDigits, digitPose };', js]);
    await p.addInitScript((J) => { window.__J = J; }, J); await p.addInitScript(fs.readFileSync(HERE + '/hands.js', 'utf8')); } });
  await R.p.evaluate(fs.readFileSync(HERE + '/../everybody.page.js', 'utf8')); await R.p.evaluate(fs.readFileSync(HERE + '/page.js', 'utf8')); const got = await R.p.evaluate((o) => EM.make(o), o); console.log(JSON.stringify(got)); return { ...R, J };
}
