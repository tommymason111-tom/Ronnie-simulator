// EACH BODY'S DOWNLOAD IS GIVEN BACK THE MOMENT IT'S UNPACKED (js/ragdoll.js handBack; 2027-01-01: KICK ABOUT's loading peaked at 535 to 553 MB, the limit's 500, and the most of
// it was the whole squad's files, twice each, and their hands, stood there till the browser got round to them). Every model and hands file the page is given is kept hold of here:
// once everybody's in, each has to be empty, and everybody has to have come.
import { launch, newPage, startGame, checker } from './lib/game.mjs'; import { problems } from './lib/memsweep.mjs';
export default async function () {
  const C = checker('bodyback'), b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await p.addInitScript(() => { const K = window.__files = [], f = Response.prototype.arrayBuffer; Response.prototype.arrayBuffer = async function () { const u = this.url, r = await f.call(this); if (/_rig\.(glb|hands)/.test(u)) K.push([u.split('/').pop().split('?')[0], r, r.byteLength]); return r; }; });
    await startGame(p, { place: 'cage', mode: 'fives' });
    await p.waitForFunction(() => window.__files.filter(x => /glb$/.test(x[0])).length > 11 && window.__files.every(x => !x[1].byteLength), null, { timeout: 30000, polling: 200 }).catch(() => {});
    const r = await p.evaluate(() => window.__files.map(([n, b, was]) => [n, was, b.byteLength])), left = r.filter(x => x[2]); console.log(`  ${r.length} files, ${(r.reduce((a, x) => a + x[1], 0) / 1e6).toFixed(0)} MB of them, ${(left.reduce((a, x) => a + x[2], 0) / 1e6).toFixed(1)} MB still held`);
    C.ok(r.filter(x => /glb$/.test(x[0])).length > 11, 'the squad never came: ' + r.length); C.ok(!left.length, 'still held: ' + left.map(x => x[0]).join(', ')); const bad = problems(p); C.ok(!bad.length, bad.join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
