// DYLAN'S DINGERS: THE STICKERS (the owner, 2027-01-01: "Add stickers that relate to all the characters but anyone can add them on any car"). What there is and where each one is on the sheet: two of each
// person's, then eight of anybody's. In the sheet's order, eight across. An id's never changed once it's out, and a new one goes on the end. The drawings: tools/dingers/stickers/, put on the sheet by tools/dingers/stickers.mjs
export const STICKERS = [
  ['kebab', 'KEBAB KING', 'ronnie'], ['bigbite', 'BIG BITE', 'ronnie'], ['greens', 'INCOMING GREENS', 'tommy'], ['handsoff', 'HANDS OFF', 'tommy'],
  ['buckleup', 'BUCKLE UP', 'chloe'], ['goodboy', 'GOOD BOY', 'chloe'], ['nolegday', 'NO LEG DAY', 'lewis'], ['bro', 'BRO', 'lewis'],
  ['matches', 'SIX MATCHES', 'harry'], ['leftonread', 'LEFT ON READ', 'harry'], ['justtheone', 'JUST THE ONE', 'aidan'], ['lastorders', 'LAST ORDERS', 'aidan'],
  ['sawred', 'SAW RED', 'noah'], ['tackle', 'THE TACKLE', 'noah'], ['shamecam', 'SHAME CAM', 'oliver'], ['middleaisle', 'MIDDLE AISLE', 'oliver'],
  ['ambush', 'THE AMBUSH', 'dylan'], ['bubbleriff', 'BUBBLE RIFF', 'dylan'], ['whoops', 'WHOOPS', 'connor'], ['norush', 'NO RUSH', 'connor'],
  ['nosefirst', 'NOSE FIRST', 'ethan'], ['shaken', 'DO NOT SHAKE', 'ethan'], ['thisbig', 'THIS BIG', 'ian'], ['notburnt', 'IT\'S NOT BURNT', 'ian'],
  ['spoiler', 'SPOILER ALERT', 'alfie'], ['halfdone', 'HALF DONE', 'alfie'], ['theknee', 'THE KNEE', 'aidanw'], ['upfirst', 'UP FIRST', 'aidanw'],
  ['freshtrim', 'FRESH TRIM', 'ben'], ['fullenglish', 'FULL ENGLISH', 'ben'], ['theworm', 'THE WORM', 'joe'], ['toasted', 'TOASTED', 'joe'],
  ['flames', 'FLAMES', ''], ['racenumber', 'RACING NUMBER', ''], ['gofaster', 'GO FASTER', ''], ['dingers', 'DYLAN\'S DINGERS', ''],
  ['chequers', 'CHEQUERS', ''], ['lightning', 'LIGHTNING', ''], ['sharkmouth', 'SHARK MOUTH', ''], ['chips', 'RUNS ON CHIPS', ''],
].map(([id, name, who]) => ({ id, name, who }));
export const SHEET = { w: 8, h: 5, cell: 256, src: './assets/dingers/stickers.webp' };
// where one is, in cells across and down; null if there's no such sticker
export const cellOf = (id) => { const i = STICKERS.findIndex(s => s.id === id); return i < 0 ? null : [i % SHEET.w, Math.floor(i / SHEET.w)]; };
