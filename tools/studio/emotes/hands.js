// (what the game would find by measuring a scan's hand: here it's known, body.py) every point of each hand with the bones it's on
window.__HANDS = (geo, rig) => { const J = window.__J, SI = geo.attributes.skinIndex.array, SW = geo.attributes.skinWeight.array, o = {};
  for (const S of ['L', 'R']) { const [a, b] = J.hands[S].v, v = new Uint32Array(b - a), i = new Uint16Array((b - a) * 4), w = new Float32Array((b - a) * 4); for (let q = 0; q < b - a; q++) { v[q] = a + q; for (let c = 0; c < 4; c++) { i[q * 4 + c] = SI[(a + q) * 4 + c]; w[q * 4 + c] = SW[(a + q) * 4 + c]; } } const m = Math.max(...w) > 2 ? 1 / 255 : 1; if (m !== 1) for (let q = 0; q < w.length; q++) w[q] *= m;
    o[S] = { ...JSON.parse(JSON.stringify(J.found[S])), fix: { v, i, w }, skin: v }; } return o; };
