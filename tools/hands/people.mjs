// Everybody with a body: whoever has a rigged model (assets/squad/<name>_rig.glb). A new person is in every list of the hands tools (and their
// tests) as soon as their model is there: node tools/hands/build.mjs <name> makes all of their files.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../assets/squad');
export const everyone = () => fs.readdirSync(DIR).filter(f => /_rig\.glb$/.test(f)).map(f => f.replace(/_rig\.glb$/, '')).sort();
