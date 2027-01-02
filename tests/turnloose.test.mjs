// SOMETHING HIDDEN THAT ISN'T JOINED TO ANYBODY'S BONES YET (a garment or a neckerchief made ahead, js/emotekit) doesn't lose the turn it's
// drawn ahead in (js/drawturns.js): it's left out, and the rest of the turn's drawn. Joined, it's drawn like anything else. An iPad's
// report from Kick About, 2.31.502: "a turn: undefined is not an object (evaluating 'skeleton.update')"
import { launch, newPage, checker } from './lib/game.mjs';
export default async function () {
  const C = checker('turnloose'), b = await launch(); try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true }); await p.goto('http://game.local/index.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
    const r = await p.evaluate(async () => {
      const { drawInTurns } = await import('./js/drawturns.js'), T = await import('three'), R = new T.WebGLRenderer({ canvas: document.createElement('canvas') }), cam = new T.PerspectiveCamera(); R.setSize(8, 8, false); cam.position.z = 3;
      const go = async (joined, all) => { const sc = new T.Scene(), drawn = [], put = (m, n) => { m.name = n; m.onAfterRender = () => drawn.push(n); sc.add(m); return m; }, mat = () => new T.MeshBasicMaterial(), box = () => new T.BoxGeometry(1, 1, 1); put(new T.Mesh(box(), mat()), 'a');
        const g = box(), n = g.attributes.position.count; g.setAttribute('skinIndex', new T.Uint16BufferAttribute(new Array(n * 4).fill(0), 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(new Array(n * 4).fill(0).map((v, k) => (k % 4 ? 0 : 1)), 4)); const s = put(new T.SkinnedMesh(g, mat()), 'prop'); s.visible = false; s.frustumCulled = false;
        if (joined) { const bone = new T.Bone(); s.add(bone); s.bind(new T.Skeleton([bone])); } put(new T.Mesh(box(), mat()), 'b'); let err = ''; try { await drawInTurns(R, sc, cam, { all: true, every: true, dot: true, meshes: all }); } catch (e) { err = String(e.message || e); } return { err, drawn: drawn.sort().join(), hidden: !s.visible }; };
      return { loose: await go(false, 9), one: await go(false, 1), joined: await go(true, 9) }; });
    for (const k of ['loose', 'one']) C.ok(!r[k].err && r[k].drawn === 'a,b' && r[k].hidden, `${k}: a prop with no bones yet lost its turn: ${JSON.stringify(r[k])}`);
    C.ok(!r.joined.err && r.joined.drawn === 'a,b,prop' && r.joined.hidden, `joined to somebody's bones, it isn't drawn ahead: ${JSON.stringify(r.joined)}`);
  } finally { await b.close(); }
  return C.fails;
}
