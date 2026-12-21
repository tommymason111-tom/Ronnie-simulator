// Loaded only with ?diagnostics=1. Keep across games, never across players.
(() => {
  const now = () => Math.round(performance.now());
  const history = [], spikes = [], errors = [], stages = [], samples = [];
  const keep = (a, v, n = 32) => { if (a.length >= n) a.shift(); a.push(v); };
  const error = msg => keep(errors, { at: now(), message: String(msg).slice(0, 240) });
  addEventListener('error', e => error(e.message || e.target?.tagName), true);
  addEventListener('unhandledrejection', e => error(e.reason));
  document.addEventListener('webglcontextlost', () => error('WebGL context lost'), true);
  performance.setResourceTimingBufferSize?.(2000);
  let previous;
  try { previous = JSON.parse(localStorage.rs_lastPerf || 'null'); } catch {}
  let start = 0, play = null, last = 0, total = 0, count = 0, index = 0, peak = 0;
  let payload = 0, tick = now(), traffic = 0, join, welcome, progress;
  const frames = new Float64Array(1800);
  const encoder = new TextEncoder();
  function stage(name) { keep(stages, { name, at: now() }, 100); }
  document.addEventListener('visibilitychange', () => { last = 0; stage(document.visibilityState); });
  function snapshot() {
    const r = window.RS, info = r?.renderer.info, net = r?.net || window.ronnieMP?.net;
    const f = Array.from(frames.subarray(0, Math.min(index, frames.length))).sort((a,b) => b-a);
    const slow = f.slice(0, Math.ceil(f.length / 100));
    const ms = frames[(index + frames.length - 1) % frames.length];
    const heap = performance.memory?.usedJSHeapSize;
    peak = Math.max(peak, heap || 0);
    return { at: now(), build: window.GAME_BUILD, stage: window.__crashStep, progress,
      fps: ms ? 1000/ms : null, frameMs: ms || null, average: total ? 1000*count/total : null,
      low1: slow.length ? 1000*slow.length/slow.reduce((a,b)=>a+b,0) : null, frames: count,
      heap, peakSampledHeap: peak || null, calls: info?.render.calls, triangles: info?.render.triangles,
      textures: info?.memory.textures, geometries: info?.memory.geometries,
      activeEmotes: r ? r.cast.filter(c=>c.emote?.active).length + Number(!!r.selfBody()?.emote?.active) : null,
      players: net?.connected ? net.players.size+1 : 0, rtt: net?.rtt || null, bytesPerSec: traffic,
      welcomeMs: welcome, start, play, elapsedToPlayMs: play == null ? null : play-start };
  }
  function report() {
    const resources = performance.getEntriesByType('resource').filter(e=>e.name.startsWith(location.origin+'/'))
      .map(e=>({ file:new URL(e.name).pathname, start:e.startTime, ms:e.duration, bytes:e.transferSize }));
    return { ...snapshot(), previous, stages, history, spikes, errors, samples, resources };
  }
  window.rsPerf = {
    report, stage, error,
    models(k,n) { progress = k+'/'+n; },
    join() { join = now(); welcome = null; },
    welcome() { if (join != null) welcome = now()-join; },
    bytes(data) { payload += encoder.encode(data).length; },
    begin(place,mode) {
      if (play != null) keep(history,snapshot());
      start = now(); play = null; last = count = total = index = 0; stage(place+'/'+mode);
    },
    frame(playing) {
      if (!playing || document.hidden) { last = 0; return; }
      const t = performance.now();
      if (play == null) { play = now(); stage('first unlocked frame'); }
      if (last) {
        const dt = t-last; total += dt; count++; frames[index++ % frames.length] = dt;
        if (dt > 50) keep(spikes,{ at:now(), ms:dt });
      }
      last = t;
    }
  };
  const box = document.createElement('details'), label = document.createElement('summary');
  box.style.cssText = 'position:fixed;z-index:2147483647;top:env(safe-area-inset-top,0px);right:0;background:#081622ee;color:white;font:13px/1.35 monospace;padding:6px;max-height:27vh;overflow:auto;pointer-events:auto';
  const out = document.createElement('pre'), save = document.createElement('button');
  save.textContent = 'Export JSON';
  save.onclick = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(report(),null,2)],{type:'application/json'}));
    link.download = 'ronnie-performance.json'; link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),60000);
  };
  box.append(label,save,out); document.body.append(box);
  const fmt = n => n == null ? '–' : Math.round(n);
  let checkpoint = -5000;
  setInterval(() => {
    const t = now();
    traffic = payload*1000/Math.max(1,t-tick); tick=t; payload=0;
    const s = snapshot();
    label.textContent = fmt(s.fps)+' FPS · PERF';
    if (box.open) out.textContent = [
      'Mean '+fmt(s.average)+' · 1% low '+fmt(s.low1)+' · '+fmt(s.frameMs)+' ms',
      'Heap MB '+fmt(s.heap ? s.heap/1e6 : null)+' · draws '+fmt(s.calls),
      'Tris '+fmt(s.triangles)+' · textures '+fmt(s.textures),
      'Geometries '+fmt(s.geometries)+' · emotes '+fmt(s.activeEmotes),
      'Online '+s.players+' · RTT '+fmt(s.rtt)+' ms',
      fmt(traffic)+' B/s · welcome '+fmt(welcome)+' ms',
      'Models '+(progress||'–')+' · play '+fmt(s.elapsedToPlayMs)+' ms',
      'Last spike '+fmt(spikes.at(-1)?.ms)+' ms', errors.at(-1)?.message || 'No errors'
    ].join('\n');
    if (t-checkpoint >= 5000) {
      checkpoint=t; keep(samples,s,740);
      try { localStorage.rs_lastPerf = JSON.stringify(s); } catch {}
    }
  },1000);
})();
