// MAP AUDIT allowlist (mapaudit.test.mjs): problems that are meant to be there, or known and left for a remodel.
// Each entry: { place?, type? (or a list), a?: regex on the code that made the first object (its stack, e.g.
// 'bench@pub.js'), b?: the same for the second, either?: true (a/b may match either way round), near?: [x, y, z, r],
// max?: the biggest size allowed (m; m2 for zfight), why: the reason }. Match on function names, not line numbers,
// so an entry survives edits to the level.
export const ALLOW = [
  // ---- Lewis's garden (garden.js)
  { place: 'garden', type: 'float', a: 'pot@garden\\.js', max: 0.2, why: "the flowers on the potted shrubs sit on their ball of leaves, and the audit leaves foliage out, so nothing seems to hold them up" },
  { place: 'garden', type: 'float', a: 'butterflyWing@garden\\.js', why: 'the butterflies are flying' },
  { place: 'garden', type: 'overlap', near: [5.6, 0.66, -14.45, 0.3], max: 0.08, why: "the incinerator's straw is stuffed in under its crooked lid, so it pokes out over the rim and through the gap" },
  // ---- Ronnie's bedroom (room.js)
  { place: 'bedroom', type: 'overlap', a: 'buildRoom@room.js:9[0-9]', b: 'buildRoom@room.js:1[01][0-9]', near: [-0.87, 0.12, -0.3, 0.3], why: "the EMERGENCY SNACKS box is slid half under the bed (its base is one solid block)" },
  // ---- the restaurant (restaurant.js)
  { place: 'restaurant', type: ['overlap', 'through', 'into'], a: 'wallDress@restfit\\.js', either: true, max: 0.15, why: 'the wall dressing (skirting, panelling, paper, cornice) runs on a few cm into the pass counter, a doorway header or the glass screen at a wall end, hidden inside it' },
  { place: 'restaurant', type: ['into', 'overlap'], near: [6.12, 3.29, -6.21, 0.3], why: 'the header over the kitchen door is bonded into the wall beside it' },
  { place: 'restaurant', type: ['into', 'overlap'], near: [-6.07, 2.15, -6.2, 0.4], why: "the private dining room's low wall is bonded into the kitchen wall" },
  { place: 'restaurant', type: 'gap', near: [6.59, 1.0, 8.2, 0.3], why: 'the cloakroom cupboard stands against the skirting board, so its back is 2cm off the wall' },
  // ---- Lidl (supermarket.js)
  { place: 'shop', type: ['into', 'through', 'overlap'], a: 'buildSupermarket@supermarket\\.js', b: 'wallX@supermarket\\.js', either: true, near: [3.4, 3.0, 2.65, 0.4], max: 0.2, why: "the bakery's corner pillar stands in the shop wall where the glazing meets it (a column bonded into the wall)" },
  { place: 'shop', type: ['into', 'through', 'overlap'], a: 'buildSupermarket@supermarket\\.js', b: 'wallX@supermarket\\.js', either: true, near: [11.0, 3.2, 8.17, 0.8], max: 0.2, why: "the bakery's corner pillar and the header over its glazing are bonded into the front wall at the far corner" },
  // ---- the pub (pub.js)
  { place: 'pub', type: ['overlap', 'into', 'through'], a: '< paper@pub\\.js', either: true, why: "the wall papers are 3-4mm skins on the walls: anything fixed to or crossing a wall meets them too (the wall itself is checked)" },
  { place: 'pub', type: ['into', 'overlap'], near: [4.6, 1.5, 16.08, 0.9], max: 0.1, why: 'the short wall beside the garden doorway is bonded into the side wall it meets' },
  { place: 'pub', type: ['overlap', 'into', 'through'], a: 'slab@oysterRestaurant\\.js:\\d+ < dress@oysterRestaurant', either: true, max: 0.08, why: "the restaurant's wall dressing (tiles, skirting, papers) runs on into the walls it meets, to their centre lines, as on the restaurant map" },
  { place: 'pub', type: 'overlap', near: [-29.27, 2.48, 0.3, 0.4], max: 0.03, why: "the restaurant's grand opening: the fluted pilaster's moulded cap is built round the door post at the opening's edge" },
  { place: 'pub', type: 'zfight', a: 'dressSeg@pub\\.js|halfDress@pub\\.js|< paper@pub\\.js|lintel@pub\\.js', either: true, max: 0.005, why: "hairlines (under 50cm2) where a moulding's or a paper's cut end or back lies in the plane of the face it stops against, behind the moulding" },
  { place: 'pub', type: ['overlap', 'through'], a: 'lintel@pub\\.js', b: 'clad@pub\\.js', either: true, max: 0.02, why: "a doorway's architrave plinth blocks are fixed over the brick slips beside it" },
  { place: 'pub', type: ['overlap', 'into', 'through', 'zfight'], a: 'darkPost@pub\\.js', either: true, max: 0.09, why: 'the dark posts stand at the ends and corners of the half walls and panel walls: the walls (and a pillar) run into them, as in a real framed partition' },
  { place: 'pub', type: 'float', a: '^box@kit\\.js:\\d+ < buildPub@pub\\.js', near: [-2.72, 2.45, 15.5, 3.0], max: 2.7, why: "the flowers in the conservatory's hanging baskets sit in their ball of leaves, and the audit leaves foliage out, so nothing seems to hold them up" },
  { place: 'pub', type: 'overlap', a: 'seg@pub\\.js', b: 'R@pub\\.js', either: true, max: 0.12, why: "the footbridges' stringers bear on the stream's sleeper edges, notched into them" },
  { place: 'pub', type: 'overlap', near: [-10.35, 1.05, -5.95, 0.2], max: 0.1, why: "the kitchen pass's cutlery caddy: knives, forks and spoons jumbled in their pots lean on each other" },
];
