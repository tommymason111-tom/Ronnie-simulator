// MAP AUDIT allowlist (mapaudit.test.mjs): problems that are meant to be there, or known and left for a remodel.
// Each entry: { place?, type? (or a list), a?: regex on the code that made the first object (its stack, e.g.
// 'bench@pub.js'), b?: the same for the second, either?: true (a/b may match either way round), near?: [x, y, z, r],
// what?: regex on the kind (e.g. 'sinks'), name?: regex on the first object's name (a word, for the brand check),
// max?: the biggest size allowed (m; m2 for zfight), why: the reason }. Match on function names, not line numbers,
// so an entry survives edits to the level.
export const ALLOW = [
  // ---- every map
  { type: ['walkthrough', 'paths'], a: '^chair@kit\\.js', why: "chairs have no footprint (kit.js chair): you walk up into one to sit on it, and the squad pull them out to sit; the tables they're round are solid" },
  // ---- Lewis's garden (garden.js)
  { place: 'garden', type: 'float', a: 'pot@garden\\.js', max: 0.2, why: "the flowers on the potted shrubs sit on their ball of leaves, and the audit leaves foliage out, so nothing seems to hold them up" },
  { place: 'garden', type: 'float', a: 'butterflyWing@garden\\.js', why: 'the butterflies are flying' },
  { place: 'garden', type: 'walkthrough', a: '^mergeAll@gardenfit5\\.js:\\d+ < wingGeo@gardenfit5\\.js:\\d+ < butterflyWing@garden\\.js', why: "the butterflies flutter over the flower beds: you walk through the air they're in, they're not in the way" },
  { place: 'garden', type: 'walkthrough', a: '^flower@gardenfit5\\.js', why: 'a flower leaning out over the edge of its bed: soft, you brush past it' },
  { place: 'garden', type: 'texel', a: '^(canGeo|bottleGeo|crispGeo)@clutter\\.js', why: "the litter's labels are drawn for the shapes they wrap (a can's rim and base rows, a crisp packet's crimped edges are plain colour): stretched only where there's nothing to stretch" },
  { place: 'garden', type: 'texel', a: '^cabinCurtains@gardenfit4\\.js', max: 6, why: 'the curtains are gathered into their tie-backs: the print bunches up with the cloth, as a real one does' },
  { place: 'garden', type: 'overlap', a: 'rod@garage\\.js', either: true, near: [2.32, 1.45, -2.74, 0.15], max: 0.06, why: "the landing net's pole runs up into the bottom of its hoop, where they're joined" },
  { place: 'garden', type: 'overlap', near: [5.6, 0.66, -14.45, 0.3], max: 0.08, why: "the incinerator's straw is stuffed in under its crooked lid, so it pokes out over the rim and through the gap" },
  // ---- Ronnie's bedroom (room.js)
  { place: 'bedroom', type: 'overlap', a: 'buildRoom@room.js:9[0-9]', b: 'buildRoom@room.js:1[01][0-9]', near: [-0.87, 0.12, -0.3, 0.3], why: "the EMERGENCY SNACKS box is slid half under the bed (its base is one solid block)" },
  // ---- the restaurant (restaurant.js)
  { place: 'restaurant', type: ['overlap', 'through', 'into'], a: 'wallDress@restfit\\.js', either: true, max: 0.15, why: 'the wall dressing (skirting, panelling, paper, cornice) runs on a few cm into the pass counter, a doorway header or the glass screen at a wall end, hidden inside it' },
  { place: 'restaurant', type: ['into', 'overlap'], near: [-6.07, 2.15, -6.2, 0.4], why: "the private dining room's low wall is bonded into the kitchen wall" },
  { place: 'restaurant', type: 'gap', near: [6.59, 1.0, 8.2, 0.3], why: 'the cloakroom cupboard stands against the skirting board, so its back is 2cm off the wall' },
  // ---- Lidl (supermarket.js)
  { place: 'shop', type: ['into', 'through', 'overlap'], a: 'buildSupermarket@supermarket\\.js', b: 'wallX@supermarket\\.js', either: true, near: [3.4, 3.0, 2.65, 0.4], max: 0.2, why: "the bakery's corner pillar stands in the shop wall where the glazing meets it (a column bonded into the wall)" },
  { place: 'shop', type: ['into', 'through', 'overlap'], a: 'buildSupermarket@supermarket\\.js', b: 'wallX@supermarket\\.js', either: true, near: [11.0, 3.2, 8.17, 0.8], max: 0.2, why: "the bakery's corner pillar and the header over its glazing are bonded into the front wall at the far corner" },
  { place: 'shop', type: ['walkthrough', 'camclip'], a: '^buildSupermarket@supermarket\\.js:\\d+$', near: [3.4, 1.0, -4.6, 0.8], why: "the STAFF ONLY doorway's clear PVC strip curtain: you push through the strips (they're see-through, and hang loose)" },
  { place: 'shop', type: 'texel', what: 'stretched', a: '@stock\\.js:\\d+ < shapes@stock\\.js', why: "the products: each label is drawn for its pot's, bottle's or bag's own shape unrolled (round the pot, up the bottle), so it reads right on the shelf (looked at close up, 2026-12-06)" },
  { place: 'shop', type: 'surface', near: [0.0, 0.66, 2.45, 0.3], max: 0.1, why: "the middle of a produce table: a 4cm gap between two crates, too narrow for food; it rests on the crates' rims either side" },
  { place: 'shop', type: 'surface', what: 'sinks', a: '^collider ', near: [0.0, 0.68, 0.0, 3.5], max: 0.06, why: "a crate of veg on the produce tables: food lands in among the produce (which you can pick up too)" },
  // ---- the pub (pub.js)
  { place: 'pub', type: ['walkthrough', 'camclip', 'scale'], a: 'pottedPlantLeaf@outdoor\\.js|^leafAt@outdoor\\.js:\\d+ < branch@outdoor\\.js', why: "leaves: the potted palms' fronds and the fig tree's lower branches spread out past the pot and the trunk; soft, you brush through them (the pots and the trunk are solid)" },
  { place: 'pub', type: ['overlap', 'into', 'through'], a: '< paper@pub\\.js', either: true, why: "the wall papers are 3-4mm skins on the walls: anything fixed to or crossing a wall meets them too (the wall itself is checked)" },
  { place: 'pub', type: ['into', 'overlap'], near: [4.6, 1.5, 16.08, 0.9], max: 0.1, why: 'the short wall beside the garden doorway is bonded into the side wall it meets' },
  { place: 'pub', type: ['overlap', 'into', 'through'], a: 'slab@oysterRestaurant\\.js:\\d+ < dress@oysterRestaurant', either: true, max: 0.08, why: "the restaurant's wall dressing (tiles, skirting, papers) runs on into the walls it meets, to their centre lines, as on the restaurant map" },
  { place: 'pub', type: 'surface', near: [6.67, 1.08, 4.56, 0.2], why: "the crate of clean pint glasses on the back bar: food rests on the glasses' upturned bases, and the rays drop down between them" },
  { place: 'pub', type: 'surface', near: [5.28, 0.5, 38, 0.3], why: "a planter: food lands on the soil, in among the plant's leaves" },
  { place: 'pub', type: 'overlap', near: [-29.27, 2.48, 0.3, 0.4], max: 0.03, why: "the restaurant's grand opening: the fluted pilaster's moulded cap is built round the door post at the opening's edge" },
  { place: 'pub', type: 'zfight', a: 'dressSeg@pub\\.js|halfDress@pub\\.js|< paper@pub\\.js|lintel@pub\\.js', either: true, max: 0.005, why: "hairlines (under 50cm2) where a moulding's or a paper's cut end or back lies in the plane of the face it stops against, behind the moulding" },
  { place: 'pub', type: ['overlap', 'through'], a: 'lintel@pub\\.js', b: 'clad@pub\\.js', either: true, max: 0.02, why: "a doorway's architrave plinth blocks are fixed over the brick slips beside it" },
  { place: 'pub', type: ['overlap', 'into', 'through', 'zfight'], a: 'darkPost@pub\\.js', either: true, max: 0.09, why: 'the dark posts stand at the ends and corners of the half walls and panel walls: the walls (and a pillar) run into them, as in a real framed partition' },
  { place: 'pub', type: 'float', a: '^box@kit\\.js:\\d+ < buildPub@pub\\.js', near: [-2.72, 2.45, 15.5, 3.0], max: 2.7, why: "the flowers in the conservatory's hanging baskets sit in their ball of leaves, and the audit leaves foliage out, so nothing seems to hold them up" },
  { place: 'pub', type: 'overlap', a: 'seg@pub\\.js', b: 'R@pub\\.js', either: true, max: 0.12, why: "the footbridges' stringers bear on the stream's sleeper edges, notched into them" },
  { place: 'pub', type: 'overlap', near: [-10.35, 1.05, -5.95, 0.2], max: 0.1, why: "the kitchen pass's cutlery caddy: knives, forks and spoons jumbled in their pots lean on each other" },
  { type: 'brand', what: 'street', name: '^(KINGS ROAD FC|PIE LANE ROVERS)$', why: "the TVs' football (tvshows.js TEAMS): made-up clubs, not addresses" },
  { place: 'pub', type: 'texel', a: '^quads@pub\\.js', why: "the conservatory's sunbeams and sun patches: soft additive light, blurred on purpose (no detail to lose)" },
  { place: 'pub', type: 'texel', what: 'blurry', a: '^window@kit\\.js:\\d+ < buildPub@pub\\.js', why: "the leaded glass onto the passage: the lead lines are soft at arm's length, the pattern's scale is the window's design" },
  { place: 'pub', type: 'texel', what: 'stretched', near: [1.88, 3.38, 32.4, 0.6], max: 5, why: "the outdoor bar's boarded ceiling: a cone of boards, they narrow to the top as real ones do" },
  { place: 'pub', type: ['into', 'through', 'gap', 'overlap'], a: 'band@oysterExterior\\.js', either: true, why: "the white band round the upper floors (oysterExterior.js band) sits on the outside walls' tops, 7cm of it in them and 3cm proud, as a band on a real building does; it stops where there are rooms both sides" },
  { place: 'pub', type: 'dark', near: [1.8, 1.5, 41, 9], max: 0.45, why: "the beer garden's far end (pub.js 'the far end: hedges and a fence'), face-on from a step away: the hedge's and trees' leaves shade each other, as real ones do; the garden's lit, nothing's missing a light" },
  // ---- the Oysterfleet's restaurant (oysterRestaurant.js), part of the pub
  { place: 'pub', type: ['into', 'overlap'], a: '^(chandelier|sconce)@oysterRestaurant\\.js', b: 'texRot@oysterRestaurant\\.js|buildRestaurant@oysterRestaurant\\.js', either: true, why: "the lamp shades are open drums (no top, no bottom): next to a turned slab of wall dressing (or a pilaster) the audit reads them as endless tubes and finds them 'in' it at floor level, a metre or more from the lamp" },
  { place: 'pub', type: ['overlap', 'through'], a: 'beam@oysterRestaurant\\.js', b: 'slab@oysterRestaurant\\.js', either: true, max: 0.13, why: "the dining room's ceiling beams run to the wall face through the cornice, which is cut round them" },
  { place: 'pub', type: ['into', 'through'], near: [-14.4, 2.6, 5.16, 0.45], max: 0.1, why: "the restaurant's angled wall by the way in is bonded into the end of the pub's wall over the doorway" },
  { place: 'pub', type: ['into', 'through', 'overlap'], near: [-16.9, 2.4, -14.5, 0.75], max: 0.12, why: "the dining room's corner by the kitchen is bonded into the kitchen wall, its end showing in the hall, where the hall's papers run into it" },
  { place: 'pub', type: 'overlap', near: [-29.2, 0.1, 0.3, 0.3], max: 0.04, why: "the grand opening's pilaster plinth is built round the door post at the opening's edge" },
  { place: 'pub', type: ['into', 'through', 'overlap'], a: '^buildPub@pub\\.js', b: 'wallBox@oysterRestaurant\\.js', either: true, max: 0.1, why: "the restaurant's parapet copings and its dark plinth run into the wall of the room they meet: a coping tucked under the taller wall, the plinth bonded round the corner" },
  { place: 'pub', type: ['into', 'through', 'overlap'], near: [-16.62, 1.6, -14.5, 1.75], max: 0.09, why: "where the restaurant's corner meets the toilet block's brick face, its coping and plinth are bonded into the brick" },
  { place: 'pub', type: 'gap', near: [-10.3, 1.6, -12.85, 0.95], max: 0.04, why: "the kitchen's walk-in cold room stands on its own, clear of the wall's skirting, so its side sits a little off the tiles above it" },
  { place: 'pub', type: 'gap', a: 'buildCarPark@carpark\\.js', b: 'buildCarPark@carpark\\.js', near: [0, 0.008, -25.485, 60.1], max: 0.06, why: "the double yellow lines along the road: two painted lines with a gap between them" },
  { place: 'pub', type: 'overlap', a: 'drawBottles@pub\\.js', either: true, max: 0.03, why: "where two runs of the underbar meet at a corner, the end fridge's bottles stand into the corner the next run's bay shares, under the counter top" },
  { place: 'pub', type: 'zfight', a: 'uvBox@outdoor\\.js', b: 'terrace@outdoor\\.js|bed@carpark\\.js', either: true, why: "the brick houses of a terrace are drawn two-sided, so their party walls (inside the row, against the next house) and their undersides (on the ground) count as meeting faces: none of it can be seen" },
];
