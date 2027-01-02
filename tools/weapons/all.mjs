// ALL THIRTEEN GUNS IN ONE FILM, about five seconds each, upright like a phone: each turning under its own name, then fired and reloaded in somebody's
// hands. Cut from the parts film.mjs made:   node tools/weapons/all.mjs <folder with film_<gun>/ in it> docs/weapons/all.mp4 [gun,gun]
import fs from 'fs'; import { execFileSync } from 'child_process';
const [dir, out, only] = process.argv.slice(2), ids = (only || 'ketchup,brown,mustard,cheese,beans,monstor,baguette,sausage,xbow,gravy,scotch,rpg,flamer').split(','), ff = (...a) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...a]), L = [];
// (from which second, for how long: all of it and its name, its working side close up, firing, the change)
const CUT = [['turn', 0, 0.8], ['turn', 6, 1.1], ['mine', 1.0, 1.3], ['ronnie', 1.5, 2.3]];
for (const id of ids) for (const [p, s, n] of CUT) { const f = `${dir}/film_${id}/${p}.mp4`, c = `${dir}/film_${id}/cut_${p}${s}.mp4`; if (!fs.existsSync(f)) { console.log('not there:', f); continue; } ff('-ss', String(s), '-i', f, '-t', String(n), '-c:v', 'libx264', '-crf', '16', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-r', '30', c); L.push(`file '${c}'\n`); }
fs.writeFileSync(`${dir}/all.txt`, L.join('')); ff('-f', 'concat', '-safe', '0', '-i', `${dir}/all.txt`, '-c:v', 'libx264', '-crf', '28', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out); console.log(out, Math.round(fs.statSync(out).size / 1024), 'KB');
