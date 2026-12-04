// MAP AUDIT allowlist (mapaudit.test.mjs): problems that are meant to be there, or known and left for a remodel.
// Each entry: { place?, type? (or a list), a?: regex on the code that made the first object (its stack, e.g.
// 'bench@pub.js'), b?: the same for the second, either?: true (a/b may match either way round), near?: [x, y, z, r],
// max?: the biggest size allowed (m; m2 for zfight), why: the reason }. Match on function names, not line numbers,
// so an entry survives edits to the level.
export const ALLOW = [
  // ---- Ronnie's bedroom (room.js)
  { place: 'bedroom', type: 'overlap', a: 'buildRoom@room.js:9[0-9]', b: 'buildRoom@room.js:1[01][0-9]', near: [-0.87, 0.12, -0.3, 0.3], why: "the EMERGENCY SNACKS box is slid half under the bed (its base is one solid block)" },
];
