// Loopback HTTP (Playwright route interception disables HTTP caching).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, launch } from './lib/game.mjs';
const env = process.env;
// Solo combinations from tests/loads.test.mjs. Multiplayer-only modes need a local room.
const solo = {
  pub:['everyone','runpub1','runpub','runpub3','boss','snd','bulkoff','bulkoff2','roam','roam0'],
  bedroom:['everyone','bulkoff','bulkoff2','roam','roam0'],
  shop:['sweep','snd','roam','roam0'],
  garden:['bbq','boss','snd','roam','roam0'],
  restaurant:['date','roam','roam0']
};
const matrix = Object.entries(solo).flatMap(([place,modes])=>modes.map(m=>place+':'+m)).join(',');
const distribution = new Map();
function record(row) {
  console.log(JSON.stringify(row));
  const key = (row.scenario||'squad')+'/'+row.cache;
  if (!distribution.has(key)) distribution.set(key,[]);
  distribution.get(key).push(row.ms);
}
const server = http.createServer((req, res) => {
  const file = path.resolve(ROOT, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  if (!file.startsWith(ROOT + '/') || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) return res.writeHead(404).end();
  const ext = path.extname(file);
  res.setHeader('Cache-Control', 'public,max-age=600');
  res.setHeader('Content-Type', ({ '.js':'application/javascript', '.html':'text/html', '.json':'application/json', '.mp3':'audio/mpeg', '.png':'image/png' })[ext] || 'application/octet-stream');
  if (ext !== '.html') return fs.createReadStream(file).pipe(res);
  res.setHeader('Content-Security-Policy', "connect-src 'self' blob: data:");
  const html=fs.readFileSync(file,'utf8');
  const source=env.ASSETS ? html.slice(0,html.indexOf('</script>')+9)+'</head><body></body>' : html;
  res.end(source.replaceAll(/https:\/\/cdn.jsdelivr.net\/npm\/(three|cannon-es)@[\d.]+\//g, '/tests/node_modules/$1/'));
});
const browser = await launch();
server.listen(0,'127.0.0.1');
await new Promise(resolve => server.once('listening',resolve));
try {
  for (const scenario of (env.ASSETS ? 'squad' : env.ALL_SOLO ? matrix : env.CASES || 'pub:everyone,shop:sweep,restaurant:date,garden:bbq,bedroom:everyone').split(',')) {
    const [place,mode] = scenario.split(':');
    for (let i=0;i<Number(env.RUNS || 1);i++) {
      const p = await browser.newPage({viewport:{width:390,height:844},userAgent:"Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1",isMobile:true,hasTouch:true});
      p.on('pageerror', e => console.error(e.message));
      await p.addInitScript(() => {
        let seed = 123;
        Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
        sessionStorage.rs_nouname = sessionStorage.rs_nowarm = '1';
        performance.setResourceTimingBufferSize(3000);
        window.samples = [];
        let last;
        function frame(t) {
          if (window.RS && RS.player.flatMode && RS.director.running && !RS.player.menuLock && !RS.G.over && !document.querySelector('#loadscreen.on')) {
            if (!last) window.playAt = performance.now();
            else samples.push(t-last);
            last=t;
          }
          requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
      });
      if (env.CPU || env.MBPS) {
        const c = await p.context().newCDPSession(p);
        await c.send('Emulation.setCPUThrottlingRate',{rate:Number(env.CPU||1)});
        if (env.MBPS) await c.send('Network.emulateNetworkConditions',{offline:false,latency:40,downloadThroughput:+env.MBPS*125000,uploadThroughput:1250000});
      }
      for (const cache of (env.COLD_ONLY ? ['cold'] : ['cold','warm'])) {
        let profiler;
        if (env.PROFILE) {
          profiler = await p.context().newCDPSession(p);
          await profiler.send('Profiler.enable');
          await profiler.send('Profiler.start');
        }
        await p.goto('http://127.0.0.1:'+server.address().port+(env.ASSETS?'/index.html?bench=':'/index.html?go=1&place=')+place+'&mode='+mode+(env.EXTRA||''));
        if (profiler) {
          const {profile} = await profiler.send('Profiler.stop');
          fs.writeFileSync(env.PROFILE, JSON.stringify(profile));
          console.log(JSON.stringify(await p.evaluate(()=>({
            dom:performance.now(),resources:performance.getEntriesByType('resource').slice(-10).map(e=>[e.name,e.startTime,e.responseEnd])
          }))));
          if (env.PROFILE_ONLY) break;
        }
        if (env.ASSETS) {
          const a=await p.evaluate(async()=>{
            const [{preloadModels},{TOMMY_DEF},{SQUAD},{modelFor}]=await Promise.all(['ragdoll','tommy','squad','rig'].map(x=>import('./js/'+x+'.js')));
            const urls=[TOMMY_DEF,...Object.values(SQUAD).filter(d=>!d.playerOnly && d.model)].map(d=>modelFor(d).url);
            const models=await preloadModels(urls);
            await Promise.all(models.map(m=>m.value.__hands));
            const resources=performance.getEntriesByType('resource');
            const bytes=re=>resources.filter(e=>re.test(e.name)).reduce((s,e)=>s+e.transferSize,0);
            return {models:urls.length,ms:Math.round(performance.now()),bytes:bytes(/./),rig:bytes(/_rig[.]/),voice:bytes(/voices/),heap:performance.memory?.usedJSHeapSize};
          });
          record({i,cache,...a});
          continue;
        }
        await p.waitForFunction(()=>window.RS && document.body.classList.contains('ready') && !document.querySelector('#loadscreen.on'),null,{timeout:240000});
        await p.evaluate(()=>document.getElementById('play-flat')?.click());
        await p.waitForFunction(()=>window.playAt,null,{timeout:120000});
        await p.addScriptTag({path:path.join(ROOT,'tests/lib/autopilot.js')});
        await p.evaluate(()=>{
          window.__apStart(42);
          window.__ap.wait=0;
          const start=RS.player.rig.position.clone();
          RS.onFrame.push(()=>{
            const player=RS.player;
            if (!window.motionAt && !player.menuLock && !player.locked && !player.stunned &&
              player.flatMove && Math.hypot(player.flatMove.x,player.flatMove.z)>0.1 &&
              player.rig.position.distanceTo(start)>0.01 &&
              RS.cast.every(c=>!c.rag || c.rag.ready)) window.motionAt=performance.now();
          });
        });
        await p.waitForTimeout(Number(env.SECONDS||5)*1000);
        const data=await p.evaluate(()=>{
          const r=performance.getEntriesByType('resource'), f=samples.slice().sort((a,b)=>b-a), info=RS.renderer.info;
          return {actual:RS.director.fullMode||RS.director.mode,ms:Math.round(playAt),mapStart:Math.round(window.__lsPlaceAt),frames:f.length,fps:1000*f.length/f.reduce((a,b)=>a+b,0),p99:f[Math.floor(f.length*.01)],heap:performance.memory?.usedJSHeapSize,...info.memory,...info.render,bytes:r.reduce((s,e)=>s+e.transferSize,0),glb:r.filter(e=>/\.(glb|pack)/.test(e.name)).map(e=>[e.name.split('/').pop(),e.transferSize,Math.round(e.responseEnd)]),motionMs:window.motionAt||null,moves:window.__ap.n,diagnostics:window.rsPerf?.report().stages,errors:window.rsPerf?.report().errors};
        });
        record({scenario,i,cache,...data});
        if (data.actual!==mode || data.errors?.length || (env.STRICT && (!data.motionMs || data.motionMs>=7000))) process.exitCode=1;
        if (env.SHOTS && !i) {
          const shot = await p.evaluate(()=>{
            const cam = new RS.THREE.PerspectiveCamera(70,390/844,0.05,40);
            cam.position.set(RS.room.start.x,1.6,RS.room.start.z);
            cam.rotation.set(-0.1,0,0,'YXZ');
            RS.renderer.render(RS.scene,cam);
            return RS.renderer.domElement.toDataURL();
          });
          fs.writeFileSync(path.join(env.SHOTS,place+'-'+mode+'-'+cache+'.png'), Buffer.from(shot.split(',')[1],'base64'));
        }
      }
      await p.context().close();
    }
  }
} finally { await browser.close(); server.close(); }

for (const [key,values] of distribution) {
  values.sort((a,b)=>a-b);
  const n=values.length;
  console.error(JSON.stringify({key,n,mean:values.reduce((a,b)=>a+b)/n,median:(values[(n-1)>>1]+values[n>>1])/2,p95:values[Math.ceil(n*.95)-1],worst:values[n-1]}));
}
