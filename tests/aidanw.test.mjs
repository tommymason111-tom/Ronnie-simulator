// AIDAN W: mainly the knee and Spurs (the owner, 2026-12-06). No Miles Morales, Spider-Man or trading-card material
// anywhere in the game's words; his lines are mostly knee or Spurs; his four emotes (THE KNEE, BEARD GROWTH, TROPHY
// CABINET, OUR YEAR) all play on him in a real game (Lidl's sweep, where he's on security) with no errors.
import { launch, newPage, startGame, checker, ROOT } from './lib/game.mjs';
import fs from 'fs';
import path from 'path';

const BANNED = /miles morales|morales|spider-?man|radioactive spider|trading card|holo(graphic)? (card|shiny)|shiny card|pok[eé]mon|binder/i;
const files = (d) => fs.readdirSync(path.join(ROOT, d)).filter(f => /\.(js|json)$/.test(f)).map(f => path.join(d, f));

export default async function () {
  const C = checker('aidanw');
  // 1. the words: none of the old material left (js/levels are the maps: no lines in them)
  for (const f of [...files('js'), ...files('tools/voice_lines')]) {
    const lines = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n');
    lines.forEach((l, i) => { const m = l.match(BANNED); if (m && !/^\s*\[?'2\.\d+\.\d+'/.test(l)) C.ok(false, `${f}:${i + 1} still has "${m[0]}"`); });      // (old update notes are history)
  }
  const sq = fs.readFileSync(path.join(ROOT, 'js/squad.js'), 'utf8'), at = sq.indexOf('\n  aidanw: {'), block = sq.slice(at, sq.indexOf('\n  ben: {', at));
  const said = [...block.matchAll(/'((?:[^'\\]|\\.)+)'/g)].map(m => m[1]).filter(s => s.length > 20 && !/\.\/assets|^#/.test(s));
  const on = said.filter(s => /knee|spurs|physio|ice pack|brace|our year|trophy|hope that kills|rebuilding|season/i.test(s));
  C.ok(said.length >= 15 && on.length / said.length >= 0.75, `Aidan W's lines aren't mostly knee and Spurs: ${on.length}/${said.length}`);
  const em = fs.readFileSync(path.join(ROOT, 'js/emotes.js'), 'utf8');
  C.ok(/aidanw: \[[^\n]*id: 'year'/.test(em) && !/id: 'cards'/.test(em), 'his OUR YEAR emote isn\'t in his list (or SHINY CARD still is)');
  const menu = fs.readFileSync(path.join(ROOT, 'js/menu.js'), 'utf8'), bio = (menu.match(/n: 'Aidan W'[^\n]*/) || [''])[0];
  C.ok(/knee/i.test(bio) && /spurs/i.test(bio), 'his MEET THE SQUAD card doesn\'t say knee and Spurs: ' + bio.slice(0, 160));

  // 2. his emotes, played on him in a game, on a phone held upright
  const b = await launch();
  try {
    const p = await newPage(b, { width: 390, height: 844, mobile: true });
    await startGame(p, { place: 'shop', mode: 'sweep', dev: true }); await p.click('#play-flat').catch(() => {});
    await p.waitForFunction(() => RS.director && RS.director.g && (RS.director.g.cast || []).some(c => c.id === 'aidanw'), null, { timeout: 30000 }).catch(() => {});
    const r = await p.evaluate(async () => { RS.renderer.setAnimationLoop(null); const aw = RS.director.g.cast.find(c => c.id === 'aidanw'); if (!aw) return { none: true };
      const { EmotePlayer } = await import('./js/emotes.js'), words = [], e = new EmotePlayer(aw, aw.scene || RS.scene, (txt) => txt && words.push(txt)), r = aw.rag, out = {};
      for (const id of ['knee', 'beard', 'spurs', 'year']) { e.start(id); let on = false, scarf = false;
        for (let i = 0; i < 300 && e.active; i++) { RS.sim(1 / 30, 1 / 30); e.update(1 / 30, false); r.animate(1 / 30); r.sync(); e.place && e.place();
          if (i === 45) { on = e.active && e.id === id; scarf = !!(e.props.yscarf && e.props.yscarf.visible); } }
        out[id] = { on, scarf, ended: !e.active }; }
      e.dispose(); out.words = words; return out; });
    C.ok(!r.none, 'Aidan W isn\'t on security in the sweep');
    if (!r.none) for (const id of ['knee', 'beard', 'spurs', 'year']) C.ok(r[id].on && r[id].ended, `his ${id} emote didn't play through: ${JSON.stringify(r[id])}`);
    if (!r.none) C.ok(r.year.scarf && r.words.some(w => /HOPE THAT KILLS/.test(w)), 'OUR YEAR: no scarf held up, or no punchline: ' + JSON.stringify(r.words));
    C.ok(!p.errors.length, 'errors: ' + p.errors.slice(0, 3).join(' | '));
  } finally { await b.close(); }
  return C.fails;
}
