// Draws the loading picture (build.js) off the page's thread, so the page and the game's own downloads never wait for it.
// In: { id, place, mood, W, H, v }. Out, as each is ready: { id, k: 'scene' | ..., blob, about }, then { id, k: 'done', about } or { id, k: 'bad' }.
self.window = self;
let had = {};
onmessage = async (e) => {
  const o = e.data, q = o.v ? '?v=' + o.v : '', t0 = performance.now(), jobs = []; try {
    const need = (l) => { l = l.filter(f => !had[f]); if (l.length) importScripts(...l.map(f => f + '.js' + q)); for (const f of l) had[f] = 1; };
    need(['build']); need(LSBUILD.FILES(o.place)); const got = performance.now() - t0; let first = 0;
    const art = {}, pics = Promise.all(PLACES[o.place].cast(o.mood).map(async (n) => { try { art[n] = await createImageBitmap(await (await fetch('../../assets/ink/load/' + n + '.webp' + q)).blob()); } catch (x) {} }));
    const send = (k, c, [type, quality], about) => { const n = jobs.length; jobs.push(c.convertToBlob({ type, quality }).then(blob => postMessage({ id: o.id, k, n, blob, about }))); };
    const it = LSBUILD.run({ ...o, art }, send); let r, drawn = false;
    while (!(r = it.next()).done) if (!drawn && jobs.length) { drawn = true; first = performance.now() - t0; await pics; }      // (the street goes to the page while the people arrive)
    await Promise.all(jobs); for (const n in art) art[n].close(); postMessage({ id: o.id, k: 'done', about: { ...r.value, ms: Math.round(performance.now() - t0), got: Math.round(got), first: Math.round(first) } });
  } catch (x) { postMessage({ id: o.id, k: 'bad', why: String(x && x.stack || x).slice(0, 400) }); }
};
