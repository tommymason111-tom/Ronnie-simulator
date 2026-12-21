import { startServer, runLoad } from './lib/loadgen.mjs';
const server = await startServer();
try {
  for (const per of [1,2,4,6,8,10,15,20]) {
    const r = await runLoad({ server, per, secs: Number(process.env.SECONDS || 10) });
    console.log(JSON.stringify(r));
    if (r.lost || r.misordered || r.leaks || r.unwelcomed || r.closed.length) process.exitCode = 1;
  }
} finally { await server.close(); }
