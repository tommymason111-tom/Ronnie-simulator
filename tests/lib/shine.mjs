// THE LOGO'S SHINE, the old one and the new one, for titleshine.test.mjs (do they look the same?) and loadinstant.test.mjs PART=bisect WHICH=shine (does WebKit live through it?)
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT } from './game.mjs';

// as it was till 2.31.459: an animated filter on each letter, and no brighter copies over them
export const OLD = `#logo.in span span{animation:hop 1.6s ease-in-out infinite,shineOld 7s ease-in-out infinite!important;animation-delay:var(--d,0s),calc(var(--d,0s) + 3s)!important} #logo span span::before,#logo span span::after{display:none!important}
@keyframes shineOld{0%,84%,92%,100%{filter:none}87%{filter:brightness(1.6) saturate(1.2)}}`;
// the new one's own rules, out of index.html, to put on another page (the new menus' title has the old one still), and the letters it needs told to it (menu.js does that here)
export const NEW = () => { const s = readFileSync(join(ROOT, 'index.html'), 'utf8'), i = s.indexOf('    #logo.in span span { animation: hop'), j = s.indexOf('    /* the bite out of the O', i); if (i < 0 || j < 0) throw new Error("index.html: the shine's rules aren't where they were"); return s.slice(i, j).replace(/\/\*[\s\S]*?\*\//g, ''); };
export const letters = () => { new MutationObserver(() => { for (const e of document.querySelectorAll('#logo .bounce > span:not([data-c])')) e.dataset.c = e.textContent; }).observe(document, { childList: true, subtree: true }); };

// the new menus' page (claude/menus-redesign), its files straight out of git, whatever's checked out
export const MENUS = '6a85e7a5f3ee973419785417cc528077a482eaf8';
let have = false; const kept = new Map();
export function menusFile(f) {
  const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 256 << 20, stdio: ['ignore', 'pipe', 'ignore'] });
  if (!have) { try { git('cat-file', '-e', MENUS + '^{commit}'); } catch (e) { git('fetch', '-q', '--depth=1', 'origin', MENUS); } have = true; }
  if (!kept.has(f)) { let d = null; try { d = git('show', `${MENUS}:${f}`); } catch (e) {} kept.set(f, d); } return kept.get(f);
}
