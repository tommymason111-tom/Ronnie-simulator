// what a browser does with a js file that was dropped once: asked again under its own name, and under another
import { launch, sleep } from './lib/game.mjs';
export default async function () {
  const b = await launch(), out = {};
  for (const drop of ['a', 'b']) for (const how of ['same', 'other']) {
    const c = await b.newContext(), p = await c.newPage(); let n = 0;
    await p.route('**/*', (r) => { const u = new URL(r.request().url()), f = u.pathname; if (f.endsWith('/' + drop + '.js') && ++n === 1) return r.abort();
      if (f.endsWith('.js')) return r.fulfill({ contentType: 'application/javascript', body: f.endsWith('/a.js') ? "import { x } from './b.js'; export const y = x + 1;" : 'export const x = 1;' });
      return r.fulfill({ contentType: 'text/html', body: '<script type="importmap">{"imports":{"./a.js":"./a.js?v=1","./b.js":"./b.js?v=1"}}</script>hi' }); });
    await p.goto('http://probe.local/index.html');
    out[`${drop} dropped, ${how}`] = await p.evaluate(async (how) => { const r = []; for (let i = 0; i < 3; i++) { try { const m = await import(i && how === 'other' ? './a.js?again=' + i : './a.js'); r.push('ok ' + m.y); } catch (e) { r.push(String(e.message).slice(0, 50)); } await new Promise(q => setTimeout(q, 200)); } return r; }, how) ; out[`${drop} dropped, ${how}`].push('asked ' + n); await c.close();
  }
  await b.close(); console.log('PROBE ' + JSON.stringify(out)); return [];
}
