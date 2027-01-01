// RACE A MATE's loading picture: Lidl as it's drawn for the others (shop.js), and out in front of it the squad's own cars (bowlcars.js, ROCKET LEAGUE's) lined up for the off,
// with somebody stood by theirs. Only ever shown on the way into RACE A MATE (menu.js, LoadInk.only)
(function () {
  // cars: [whose, across the screen from its middle, how far off, which way it points (degrees round from square across)]; who: who's stood about
  const SPOT = {
    wide: { cars: [['tommy', -4.6, 13.2, -64], ['dylan', -1.55, 11.9, -72], ['connor', 1.75, 11.9, -106], ['chloe', 4.9, 13.2, -116]], who: { aidan_boot: [-6.6, 12.4], lewis_point: [6.9, 12.5] } },
    tall: { cars: [['tommy', -2.05, 13.6, -62], ['chloe', 0.55, 13.2, -84], ['connor', 1.45, 9.9, -108], ['dylan', -0.95, 8.9, -74]], who: { ronnie_kebab: [-2.5, 10.2], lewis_point: [2.15, 7.9] } },
  };
  const at = (S) => SPOT[S.W > S.H ? 'wide' : 'tall'];
  function people(S) {
    // (Lidl's seen from the side, and a car's worked out square on to the picture: so the cars have a place of their own, across and away, turned into the street's)
    const q = at(S), T = (p) => { const w = S.unview(p[0], p[2]); return [w[0], p[1], w[1]]; }, S2 = Object.assign({}, S, { P: (p) => S.P(T(p)), fill: (P, ...o) => S.fill(P.map(T), ...o), glow: (p, ...o) => S.glow(T(p), ...o), cam: Object.assign({}, S.cam, { x: 0 }) });
    for (const [n, x, z, a] of q.cars) window.BOWLCARS[n](S2, x, z, a, n === 'connor' ? { fire: 0.36 } : {});
    S.people(Object.keys(q.who).map(n => [n, ...S.unview(...q.who[n])]));
  }
  const cast = () => [...new Set(Object.values(SPOT).flatMap(q => Object.keys(q.who)))];
  window.PLACES.shoprace = { icon: 'car', moods: ['day'], title: 'RACE A MATE', hint: { day: 'Mind the trolleys.' }, draw: window.PLACES.shop.draw, high: window.PLACES.shop.high, people, cast };
})();
