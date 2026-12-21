// One rendered phone viewport, N-1 protocol peers and a private local worker.
import { labLaunch, labPage, pilot, sleep } from './lib/mplab.mjs';
import { openMenu, hostRoom, pickGame, tapIn } from './lib/room.mjs';
import { startRoomHost } from './lib/roomhost.mjs';
import { lightPlayer, CHARS } from './lib/stress.mjs';
const env = process.env, size = Number(env.PLAYERS || 10);
const host = await startRoomHost(), b = await labLaunch(), peers = [];
try {
  const p = await labPage(b,host,{key:'H',net:env.NET || 'lan'});
  await p.addInitScript(()=>Object.defineProperty(navigator,'userAgent',{value:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'}));
  await openMenu(p,p.relay,'&diagnostics=1');
  const code = await hostRoom(p,'HOSTY',CHARS[0]);
  const build = await p.evaluate(()=>window.GAME_BUILD);
  const t = Date.now();
  for(let i=1;i<size;i++) {
    host.links.set('L'+i,env.NET || 'lan');
    peers.push(lightPlayer(host.lab('L'+i),code,{name:'PLAYER '+i,char:CHARS[i%CHARS.length],build,seed:i,still:0}));
  }
  await p.waitForFunction(n=>ronnieMP.net.players.size===n && [...ronnieMP.net.players.values()].every(x=>x.ready),size-1,{timeout:90000});
  console.log({peersReadyMs:Date.now()-t});
  await pickGame(p,env.PLACE||'pub',env.MODE||'everyone',false);
  await p.evaluate(()=>document.getElementById('go').click());
  await tapIn(p);
  await p.waitForFunction(()=>window.rsPerf?.report().play && !document.querySelector('#loadscreen.on'),null,{timeout:180000,polling:500});
  await pilot(p,42);
  await p.evaluate(()=>{ window.__ap.wait=0; });
  const start = Date.now();
  while (Date.now()-start < Number(env.DURATION || 30)*1000) {
    await sleep(10000);
    console.log(JSON.stringify(await p.evaluate(()=>{
      const {resources,samples,history,...stats}=rsPerf.report();
      return {...stats,walks:__ap.n.walks,avatars:[...RS.net.players.values()].filter(x=>x.avatar).length};
    })));
  }
  console.log(JSON.stringify({errors:p.errors,peers:peers.map(({st})=>[st.sent,st.got,st.closes])}));
  if(p.errors.length || peers.some(x=>x.st.closes.length) || !await p.evaluate(n=>RS.net.connected && RS.net.players.size===n,size-1)) process.exitCode=1;
} finally {
  for(const peer of peers) peer.stop();
  await b.close(); await host.close();
}
