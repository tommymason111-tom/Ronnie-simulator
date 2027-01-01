// Exaggerated height spread for the squad sheets/turnarounds: heights stretched SPREAD x around the squad average,
// every head the same size (average height / 3.4), bodies scaled to fill the rest.
export const SPREAD = 1.75;
export const HEIGHTS = { ronnie: 1.80, tommy: 1.68, aidan: 1.78, connor: 1.80, lewis: 1.91, harry: 1.83, alfie: 1.80, ethan: 1.78, oliver: 1.75, dylan: 1.65, ian: 1.78, aidanw: 1.68, ben: 1.80, noah: 1.78, chloe: 1.68, joe: 1.68 };
// (Joe came after everyone's pictures were signed off: he's left out of the average, or every one of them would change size)
const SIGNED = Object.entries(HEIGHTS).filter(([k]) => k !== 'joe').map(([, v]) => v);
export const MEAN = SIGNED.reduce((a, b) => a + b, 0) / SIGNED.length;
export const shownH = (H) => MEAN + SPREAD * (H - MEAN);
export function scaledCT(P) { const h = MEAN / 3.4, Hd = shownH(P.H); return { bs: (Hd - h) / P.chinY, hs: h / (P.H - P.chinY), Hd }; }
