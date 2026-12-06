// WHO YOU ARE, BY NAME (js/youname.js): the squad's lines, the attack cards and Ben's film were written to Ronnie ("Ron",
// "Ronnie"). Playing as someone else (multiplayer: Tommy, Beth...), every line about you uses your own character's name
// instead: toYou("TURKEY, RON. NOW.") -> "TURKEY, TOMMY. NOW." (the case kept). main.js tells it who you are (setYou).
// A voiced line changed this way has no clip of its own (voices.js), so it's shown without the voice.
let idOf = () => 'ronnie', nameOf = (id) => id === 'ronnie' ? 'Ron' : id ? id[0].toUpperCase() + id.slice(1) : 'Ron';
export function setYou(getId, getName) { if (getId) idOf = getId; if (getName) nameOf = getName; }
const idOf0 = idOf, nameOf0 = nameOf;
export function resetYou() { idOf = idOf0; nameOf = nameOf0; }      // (a game ending: nothing of it held here)
export function youId() { try { return idOf() || 'ronnie'; } catch (e) { return 'ronnie'; } }
// your name, as the squad calls you ("Ron" for Ronnie)
export function youName(id = youId()) { if (id === 'ronnie') return 'Ron'; try { return nameOf(id) || 'Ron'; } catch (e) { return 'Ron'; } }
export function toYou(s, id = youId()) {
  if (s == null || id === 'ronnie') return s;
  const N = youName(id);
  return String(s).replace(/\b(?:Ronnie|Ron)\b/gi, (m) => m === m.toUpperCase() ? N.toUpperCase() : N);
}
