// The white room with TOMMY'S NEW BODY in the game's own page: the game's emotes, props, holds and joint limits run on a stand-in made
// from the new body (body.py), and the new body itself is drawn, moved by the stand-in's bones (page.js). Nothing in the game changes: the files are swapped here, in this page only.
import fs from 'fs'; import { execFileSync } from 'child_process'; import path from 'path'; import { room } from '../lib.mjs';
const HERE = import.meta.dirname, ROOT = path.resolve(HERE, '../../..'), read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const swap = (s, a, b, what) => { if (typeof a === 'string' ? !s.includes(a) : !a.test(s)) throw new Error('emotes/room.mjs: the game has changed: ' + what); return s.replace(a, b); };
export const EIGHT = ['finger', 'griddy', 'sixseven', 'backflip', 'ball', 'older', 'help', 'broccoli'];
export async function emoteRoom(dir, o = {}) {
  const J = JSON.parse(fs.readFileSync(dir + '/body.json', 'utf8')), js = 'application/javascript', glb = 'model/gltf-binary';
  const R = await room({ ...o, before: async (p) => {
    const put = (re, f) => p.route(re, (r) => { const x = f(); return x ? r.fulfill({ body: x[0], contentType: x[1] }) : r.fulfill({ status: 404, body: '' }); });
    await p.addInitScript(() => { try { sessionStorage.setItem('rs_handmesh', '0'); } catch (e) {} });      // (his hands are made already)
    await put(/\/assets\/squad\/tommy_rig\.glb/, () => [fs.readFileSync(dir + '/game.glb'), glb]); await put(/\/assets\/squad\/tommy_rig\.(hands2?|prep)/, () => null); await put(/\/__clothes\.json/, () => fs.existsSync(dir + '/clothes.json') ? [fs.readFileSync(dir + '/clothes.json'), 'application/json'] : null); await put(/\/__body\.glb/, () => [fs.readFileSync(dir + '/body.glb'), glb]);
    await put(/\/js\/tommy\.js/, () => [swap(read('js/tommy.js'), /bind: \{ sh: .*?headZ[^}]*\}/, () => 'bind: ' + JSON.stringify({ ...J.bind, girdle: 1, rest: { uArmOut: 7, uArmFwd: 3, elbow: 15, palmBack: 12 } }), 'TOMMY_DEF.rig.bind'), js]);
    await put(/\/js\/rig\.js/, () => [swap(read('js/rig.js'), 'A = handsOf(', "A = rig.who === 'tommy' && globalThis.__HANDS ? globalThis.__HANDS(geo, rig) : handsOf(", 'bindDigits') + '\nglobalThis.__rig = { rebindDigits, digitPose };', js]);
    // (ONE DAY OLDER's last pose: his hands on his waist, elbows out, fingers forward: aimed at his hip joint they hung by his sides, his arms all but straight)
    await put(/\/js\/emotekit\/tommy\.js/, () => { let s = read('js/emotekit/tommy.js'); for (const [a, b] of [['r.parts.uLegL.def.a.y + 0.07 * kH;', 'r.parts.uLegL.def.a.y + 0.15 * kH;'], ['0.05, Math.max(polish, hips), [0.8, 0.5]);', '0.05, Math.max(polish, hips), hips > polish ? [1.2, 0.1] : [0.8, 0.5]);'], ['? [0.6, 0.5] : [0.9, 0.7]);', '? [0.6, 0.5] : k4 > 0 ? [0.9 + 0.3 * k4, 0.7 - 0.6 * k4] : [0.9, 0.7]);'],
      ['ph === 3 ? { R: [-1, 0.2, 0] } : undefined', 'ph === 3 ? { R: [-1, 0.2, 0] } : t > 3.32 ? { L: [0.9, 0.15, 0.4], R: [-0.9, 0.15, 0.4] } : undefined'], ['ph === 3 ? { R: [0, 0.1, 1] } : undefined', 'ph === 3 ? { R: [0, 0.1, 1] } : t > 3.32 ? { L: [-0.35, -0.55, 0.76], R: [0.35, -0.55, 0.76] } : undefined']]) s = swap(s, a, b, 'ONE DAY OLDER'); return [s, js]; });
    await put(/\/js\/jointrules\.js/, () => [swap(read('js/jointrules.js'), 'UP = 25 * R', 'UP = 22 * R', 'the ankle'), js]);
    await put(/\/js\/joints\.js/, () => [swap(read('js/joints.js'), 'rollIn: 90, rollOut: 70, rollOutUp: 100, elbow: 150, forearm: 80, back: 70, fwd: 75, little: 20, thumb: 30', 'rollIn: 73, rollOut: 60, rollOutUp: 88, elbow: 148, forearm: 73, back: 69, fwd: 74, little: 19.5, thumb: 29', 'LIM'), js]);      // (his arms' limits a few degrees early: the rule follows a quick move a picture late)
    await put(/\/js\/ragdoll\.js/, () => [swap(read('js/ragdoll.js'), /\n    jointRules\(this\);/, (x) => '\n    if (globalThis.EM && EM.r === this) EM.plant();' + x + ' if (globalThis.EM && EM.r === this) EM.toes();', 'jointRules in animate'), js]);      // (his feet kept where they stand: page.js plant)
    await p.addInitScript((J) => { window.__J = J; }, J); await p.addInitScript(fs.readFileSync(HERE + '/hands.js', 'utf8')); } });
  await R.p.evaluate(fs.readFileSync(HERE + '/../everybody.page.js', 'utf8')); await R.p.evaluate(fs.readFileSync(HERE + '/page.js', 'utf8')); const got = await R.p.evaluate((o) => EM.make(o), o);
  // the game's own arm limits (js/joints.js) go by which way the middle of his upper arm and forearm run (LINES: measured on his old body): this body's, measured as armlines.py does
  const geo = await R.p.evaluate(() => JJ.geo(EM.av)), line = JSON.parse(execFileSync('python3', ['-c', 'import sys, json; sys.path.insert(0, sys.argv[1]); from everybody import skinline, np; G = json.load(sys.stdin); a, b, _ = skinline(np.array(G["line"]["arm"]), 0); print(json.dumps([round(a, 1), round(b, 1), *(round(x, 2) for x in G["middle"])]))', HERE + '/..'], { input: JSON.stringify(geo) })); await R.p.evaluate(async (l) => { const m = await import('/js/joints.js'); m.LINES.tommy = l; EM.r.arms2 = null; EM.still(60); }, line); got.arms = line;
  console.log(JSON.stringify(got)); return { ...R, J };
}
