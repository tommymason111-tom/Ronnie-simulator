// The shop's packaging (Lidl: its own brands, Crownfield, Snaktastic, Fin Carré, Freeway, Milbona and the rest, next to
// the big UK names it sells, Heinz, Cadbury, Haribo, McVitie's, MONSTER; real brands are the owner's call, 2026-12-06).
// Every product design on the shelves, its price and its shelf-edge ticket, painted once
// onto ONE big picture (the products' atlas) that every product shares: a product is drawn with its own patch of it
// (stock.js passes each copy its patch), so a shelf of forty different products is one draw, not forty.
//
// Each design: what it is (cat), its shape (fam: the shape it's built from, stock.js), its size in metres (dims:
// across, up, deep), what the pack says (brand, name, size), its price (and a LIDL PLUS price or a multibuy), how
// fast it sells (pop: 0 nobody buys it, 1 gone by lunchtime), and how it's painted (the painter of its shape, with
// its colours and its picture).
//
// The atlas: a patch per design, laid out the way its shape is wrapped (stock.js builds the shapes to match):
//   boxes, bags, bars, packs and trays: the front (the face with the label) on the left 3/4 of the patch (the back shows
//     it too), the sides on the right quarter (the top and bottom are one plain spot at its top);
//   round things (tins, cans, jars, pots, tubes, bottles): unrolled round the pack, the front in the middle, the
//     height of the pack up the patch (the label exactly where it is on the pack).
// Every patch sits on a 16-pixel grid with an 8-pixel margin of its own edge colour round it, so even far off (the
// picture's smaller copies) no product picks up its neighbour's colours (and the shader clamps inside its patch).
import * as THREE from './three.js'; import { onReseed } from './standin.js';
import { FONT } from '../textures.js';
import { shared } from '../memory.js';

export const BRAND = 'LIDL';       // the shop's name (signs, logo, tickets, posters, cartons)
export const PLUS = BRAND + ' PLUS';  // its app (the yellow price on a ticket)

// ---------------------------------------------------------------- the catalogue
// prices in pounds; size: what's printed on the pack; pic: the picture on it (PICS below)
const C = [];
const add = (cat, fam, list, common) => list.forEach(([key, name, price, o]) => C.push({ cat, fam, key: cat + ':' + key, name, price, pop: 0.5, ...common, ...o }));
// --- breakfast
add('cereal', 'box', [
  ['flakes', 'CORN FLAKES', 1.19, { bg: '#f4f1e6', acc: '#e8a020', pic: 'flakes', pop: 0.7 }],
  ['choc', 'CHOCO RICE PUFFS', 1.49, { bg: '#5a3218', acc: '#ffc94a', pic: 'puffs', pop: 0.8 }],
  ['loops', 'HONEY LOOPS', 1.49, { bg: '#f7c331', acc: '#8a4a10', pic: 'loops', fg: '#5a2a08' }],
  ['bran', 'BRAN FLAKES', 1.15, { bg: '#2e6b3a', acc: '#e8c890', pic: 'flakes' }],
  ['fruit', 'FRUIT & FIBRE', 1.65, { bg: '#7a2a5a', acc: '#f0d8b0', pic: 'fruitflakes' }],
  ['wheat', 'WHEAT BISCUITS 24', 1.39, { bg: '#e8d6a8', acc: '#1e5aa8', pic: 'wheat', fg: '#1e3a78', dims: [0.2, 0.25, 0.11] }],
  ['granola', 'CRUNCHY GRANOLA', 1.99, { bg: '#2b2b2b', acc: '#e0a040', pic: 'granola', dims: [0.16, 0.26, 0.06] }],
  ['frosted', 'FROSTED FLAKES', 1.59, { bg: '#1e78c8', acc: '#ff8a1f', pic: 'flakes', joke: 'RONNIE SIZE' }],
], { brand: 'CROWNFIELD', size: '500g', dims: [0.19, 0.28, 0.07] });
add('spread', 'jar', [
  ['choc', 'CHOCOLATE HAZELNUT SPREAD', 1.59, { glass: '#4a2410', label: '#f4e6c8', acc: '#7a3a12', pop: 0.6, tname: 'HAZELNUT SPREAD', brand: 'CHOCO NUSSA' }],
  ['peanut', 'SMOOTH PEANUT BUTTER', 1.49, { glass: '#b8742a', label: '#ffd400', acc: '#c8102e', tname: 'PEANUT BUTTER' }],
  ['straw', 'STRAWBERRY JAM', 0.89, { glass: '#a8102a', label: '#fff8ea', acc: '#c8102e', lid: '#d8b040' }],
  ['apricot', 'APRICOT JAM', 0.89, { glass: '#e88a1a', label: '#fff8ea', acc: '#e07a10', lid: '#d8b040' }],
  ['honey', 'CLEAR HONEY', 1.79, { glass: '#e8a018', label: '#2a2a2a', acc: '#f0c040', lid: '#e8c040' }],
  ['marm', 'THICK CUT MARMALADE', 0.99, { glass: '#d86a10', label: '#f4ecd8', acc: '#2e6b3a', lid: '#e8e0c8' }],
], { brand: 'BRAMWELLS', size: '400g', dims: [0.08, 0.11, 0.08], lid: '#c8c8c8' });
// --- cupboard
add('tin', 'tin', [
  ['beans', 'BEANZ', 1.40, { bg: '#13a3b8', acc: '#ff7a2a', pic: 'beans', pop: 0.8, brand: 'HEINZ', tname: 'HEINZ BEANZ' }],
  ['soup', 'CREAM OF TOMATO SOUP', 1.30, { bg: '#c8102e', acc: '#fff3e0', pic: 'soup', brand: 'HEINZ' }],
  ['toms', 'CHOPPED TOMATOES', 0.39, { bg: '#2e7d32', acc: '#e53935', pic: 'toms', pop: 0.7, brand: 'BARESA' }],
  ['corn', 'SWEETCORN', 0.49, { bg: '#1e4ea8', acc: '#ffd400', pic: 'corn', dims: [0.074, 0.085, 0.074] }],
  ['hoops', 'SPAGHETTI HOOPS', 0.95, { bg: '#ff8f00', acc: '#e53935', pic: 'hoops', brand: 'HEINZ' }],
  ['chick', 'CHICKPEAS', 0.49, { bg: '#f4ecd8', acc: '#8a6a2a', pic: 'peas', fg: '#5a3a12' }],
  ['ravioli', 'BEEF RAVIOLI', 1.25, { bg: '#7a1a1a', acc: '#f0c890', pic: 'ravioli', brand: 'HEINZ' }],
  ['pud', 'CREAMED RICE PUDDING', 0.95, { bg: '#f4f1e6', acc: '#1e5aa8', pic: 'pud', fg: '#1e3a78', brand: 'AMBROSIA', tname: 'RICE PUDDING' }],
], { brand: 'FRESHONA', size: '400g', dims: [0.074, 0.11, 0.074] });
add('pasta', 'bag', [
  ['fusilli', 'FUSILLI', 0.55, { bg: '#1565c0', pic: 'fusilli', pop: 0.6 }],
  ['penne', 'PENNE', 0.55, { bg: '#2e7d32', pic: 'penne', pop: 0.6 }],
  ['spag', 'SPAGHETTI', 0.55, { bg: '#c62828', pic: 'spaghetti', dims: [0.1, 0.27, 0.04] }],
  ['rice', 'LONG GRAIN RICE', 0.65, { bg: '#f4f1e6', fg: '#1e4ea8', pic: 'rice', brand: 'GOLDEN SUN', size: '1kg', dims: [0.14, 0.2, 0.06] }],
  ['farf', 'FARFALLE', 0.69, { bg: '#ffb300', fg: '#5a2a08', pic: 'farfalle' }],
], { brand: 'COMBINO', size: '500g', dims: [0.13, 0.22, 0.05], window: true });
// --- crisps, sweets, chocolate, biscuits
add('crisps', 'bag', [
  ['salted', 'READY SALTED', 1.15, { bg: '#c8102e', pop: 0.8 }],
  ['vinegar', 'SALT & VINEGAR', 1.15, { bg: '#1e5aa8', pop: 0.7 }],
  ['cheese', 'CHEESE & ONION', 1.15, { bg: '#2e7d32', pop: 0.8 }],
  ['prawn', 'PRAWN COCKTAIL', 1.15, { bg: '#d81b60' }],
  ['bacon', 'SMOKY BACON', 1.15, { bg: '#6a2a12' }],
  ['chilli', 'SWEET CHILLI', 1.25, { bg: '#e8590c' }],
  ['tortilla', 'TORTILLA CHIPS', 0.79, { bg: '#ffb300', fg: '#7a1a1a', pic: 'tortilla', size: '200g', dims: [0.18, 0.28, 0.08] }],
  ['sharing', 'SEA SALT SHARING BAG', 1.29, { bg: '#22324a', pic: 'chips', size: '150g', joke: 'SHARING? NO', dims: [0.2, 0.3, 0.09] }],
], { brand: 'SNAKTASTIC', size: '6 x 25g', pic: 'chips', dims: [0.17, 0.26, 0.09] });
add('sweets', 'bag', [
  ['worms', 'TANGFASTICS', 1.25, { bg: '#e91e63', pic: 'worms', pop: 0.7, size: '160g' }],
  ['babies', 'JELLY BABIES', 1.25, { bg: '#ff9800', pic: 'babies', brand: "BASSETT'S", size: '190g' }],
  ['bottles', 'FIZZY COLA', 1.25, { bg: '#5d3a1a', pic: 'colas', size: '160g' }],
  ['stars', 'STARMIX', 1.25, { bg: '#7cb342', pic: 'stars', size: '160g' }],
  ['mallow', 'CHAMALLOWS', 1.25, { bg: '#f8bbd0', fg: '#c2185b', pic: 'mallows', dims: [0.15, 0.22, 0.08], size: '140g' }],
  ['mints', 'EXTRA STRONG MINTS', 0.69, { bg: '#e0f0f8', fg: '#1e4ea8', pic: 'mints', brand: 'TREBOR' }],
], { brand: 'HARIBO', size: '200g', dims: [0.13, 0.19, 0.06] });
add('choc', 'bar', [
  ['milk', 'DAIRY MILK', 1.35, { bg: '#4a1a7a', pop: 0.8, brand: 'CADBURY', size: '95g' }],
  ['caramel', 'SALTED CARAMEL', 0.85, { bg: '#c8102e' }],
  ['nutty', 'WHOLE NUT', 0.85, { bg: '#e8a020', fg: '#4a2410' }],
  ['dark', 'DARK 70%', 0.95, { bg: '#1a1a1a', fg: '#e8c890', brand: 'J.D. GROSS', size: '125g' }],
  ['white', 'WHITE CHOCOLATE', 0.69, { bg: '#f0e8d0', fg: '#5d3a1a' }],
  ['mint', 'MINT CRISP', 0.85, { bg: '#2e8a5a' }],
  ['orange', 'ORANGE CRUNCH', 0.85, { bg: '#ff8a1f', fg: '#3a1a0a' }],
  ['family', 'DAIRY MILK', 3.25, { bg: '#4a1a7a', joke: 'SERVES 1', dims: [0.15, 0.22, 0.022], size: '360g', plus: 2.75, brand: 'CADBURY', tname: 'DAIRY MILK 360G' }],
], { brand: 'FIN CARRÉ', size: '100g', dims: [0.1, 0.16, 0.018] });
add('biscuit', 'tube', [
  ['digest', 'DIGESTIVES', 1.25, { bg: '#1e5aa8', bis: '#d8a060', pop: 0.7, brand: "McVITIE'S" }],
  ['chocdig', 'MILK CHOC DIGESTIVES', 0.89, { bg: '#5a2a8a', bis: '#6a3a1a' }],
  ['hobs', 'HOBNOBS', 1.50, { bg: '#2e6b3a', bis: '#c89050', brand: "McVITIE'S", size: '300g' }],
  ['custard', 'CUSTARD CREAMS', 0.49, { bg: '#f9a825', bis: '#f0d080', fg: '#7a3a08' }],
  ['bourbon', 'BOURBON CREAMS', 0.49, { bg: '#4a2410', bis: '#5a2a12' }],
  ['ginger', 'GINGER NUTS', 0.45, { bg: '#c8590c', bis: '#b8742a' }],
], { brand: 'TOWER GATE', size: '400g', dims: [0.068, 0.2, 0.068] });
// --- bread (packed loaves, on the bread shelf)
add('loaf', 'loaf', [
  ['white', 'MEDIUM WHITE', 0.75, { bg: '#1e5aa8', crust: '#d8a060', pop: 0.8 }],
  ['brown', 'WHOLEMEAL', 0.79, { bg: '#8d6e63', crust: '#8a5a2a' }],
  ['seeded', 'SEEDED BATCH', 1.15, { bg: '#2e6b3a', crust: '#b07840', seeds: 1 }],
  ['brioche', 'BRIOCHE LOAF', 1.49, { bg: '#c8102e', crust: '#e0902a' }],
], { brand: 'ROWAN HILL', size: '800g', dims: [0.26, 0.13, 0.12] });
// --- drinks
add('can', 'can', [
  // (MONSTER ENERGY: the cans are energycan.js's (nrg: its variant), the same cans as everywhere else in the game; only
  // their tickets are painted here)
  ['monster', 'MONSTER ENERGY', 1.35, { bg: '#0b0c0b', fg: '#5ee01c', mon: 1, nrg: 0, pop: 0.9, dims: [0.066, 0.168, 0.066], size: '500ml' }],
  ['monmango', 'MONSTER MANGO LOCO', 1.35, { bg: '#62c3ea', fg: '#16324a', mon: 1, nrg: 1, pop: 0.8, dims: [0.066, 0.168, 0.066], size: '500ml' }],
  ['monwhite', 'MONSTER ULTRA WHITE', 1.35, { bg: '#f2f3f1', fg: '#5c6268', mon: 1, nrg: 2, pop: 0.7, dims: [0.066, 0.168, 0.066], size: '500ml' }],
  ['cola', 'FREEWAY COLA', 0.55, { bg: '#c8102e', fg: '#ffffff', pop: 0.7 }],
  ['zero', 'FREEWAY ZERO', 0.55, { bg: '#1a1a1a', fg: '#e53935' }],
  ['orange', 'FREEWAY ORANGE', 0.45, { bg: '#ff8f00', fg: '#1e5aa8' }],
  ['lemon', 'FREEWAY LEMON & LIME', 0.45, { bg: '#7cc242', fg: '#ffffff' }],
  ['ginger', 'GINGER BEER', 0.95, { bg: '#f4f0e0', fg: '#2e7d32', brand: 'OLD JAMAICA' }],
  ['zapp', 'ENERGY DRINK', 1.45, { bg: '#1e4ea8', fg: '#ffd400', brand: 'RED BULL', size: '355ml' }],
], { brand: 'FREEWAY', size: '330ml', dims: [0.066, 0.115, 0.066] });
add('bottle', 'bottle', [
  ['cola', 'FREEWAY COLA 2L', 1.25, { liquid: '#2a1206', label: '#c8102e', cap: '#c8102e', fg: '#fff', pop: 0.8, multi: [2, 2.0] }],
  ['diet', 'FREEWAY DIET 2L', 1.25, { liquid: '#2a1206', label: '#e8e8e8', cap: '#9aa0a6', fg: '#c8102e' }],
  ['orange', 'FREEWAY ORANGE 2L', 0.99, { liquid: '#ff8f00', label: '#1e5aa8', cap: '#1e5aa8', fg: '#fff' }],
  ['lemonade', 'CLOUDY LEMONADE 2L', 0.89, { liquid: '#efe8c0', label: '#2e7d32', cap: '#ffd400', fg: '#fff' }],
  ['still', 'STILL SPRING WATER 2L', 0.29, { liquid: '#cfe6f2', label: '#1e88e5', cap: '#1e88e5', fg: '#fff', brand: 'SASKIA', pop: 0.7 }],
  ['sparkle', 'SPARKLING WATER 2L', 0.35, { liquid: '#cfe6f2', label: '#2e7d32', cap: '#2e7d32', fg: '#fff', brand: 'SASKIA' }],
  ['squash', 'ORANGE SQUASH', 1.50, { liquid: '#ff9f1a', label: '#ffffff', cap: '#ff8f00', fg: '#e8590c', dims: [0.09, 0.27, 0.09], size: '1L', tname: 'ORANGE SQUASH 1L', lab: [0.26, 0.66], brand: 'ROBINSONS', price: 1.50 }],
], { brand: 'FREEWAY', size: '2L', dims: [0.105, 0.33, 0.105] });
add('wine', 'wine', [
  ['red', 'CÔTES DU RONNIE', 4.99, { glass: '#1e2a12', label: '#f4ecd8', acc: '#7a1020', cap: '#7a1020', pop: 0.6 }],
  ['malbec', 'MALBEC', 5.49, { glass: '#1a1a12', label: '#1a1a1a', acc: '#d8b040', cap: '#1a1a1a', fg: '#e8d8a8', brand: 'CIMAROSA' }],
  ['merlot', 'MERLOT', 4.49, { glass: '#20301a', label: '#fff8e0', acc: '#4a0a1a', cap: '#4a0a1a', brand: 'CIMAROSA' }],
  ['pinot', 'PINOT GRIGIO', 4.79, { glass: '#d8e0b0', label: '#f4f4f0', acc: '#2e6b3a', cap: '#d8c890', pop: 0.6, brand: "CA' DI PONTI" }],
  ['sauv', 'SAUVIGNON BLANC', 5.29, { glass: '#3a5a2a', label: '#f4f4f0', acc: '#1e4ea8', cap: '#e8e8e0', brand: 'CIMAROSA' }],
  ['rose', 'ROSÉ', 4.49, { glass: '#f0b8b0', label: '#ffffff', acc: '#c2185b', cap: '#f8d0d8', brand: 'CIMAROSA' }],
  ['chateau', 'CHÂTEAU RONNIE', 6.99, { glass: '#1e1a12', label: '#f4ecd8', acc: '#8a6a1a', cap: '#d8b040', joke: 'GRAND CRU (SNACK)' }],
  ['fizz', 'PROSECCO', 6.49, { glass: '#1e3a1a', label: '#f4f4f0', acc: '#d8b040', cap: '#d8b040', fizz: 1, pop: 0.6, brand: 'ALLINI' }],
], { brand: 'RONNIE ESTATES', size: '75cl', dims: [0.076, 0.3, 0.076] });
// --- chilled
add('milk', 'milk', [
  ['whole', 'WHOLE MILK 4 PINTS', 1.45, { cap: '#1e5aa8', stripe: '#1e5aa8', pop: 0.7 }],
  ['semi', 'SEMI SKIMMED 4 PINTS', 1.45, { cap: '#2e8a3a', stripe: '#2e8a3a', pop: 1.0 }],
  ['skim', 'SKIMMED MILK 4 PINTS', 1.45, { cap: '#c8102e', stripe: '#c8102e', pop: 0.4 }],
  ['one', '1% FAT MILK 4 PINTS', 1.45, { cap: '#f08a1a', stripe: '#f08a1a', pop: 0.4 }],
], { brand: 'MILBONA', size: '2.272L', dims: [0.12, 0.25, 0.12] });
add('yog', 'pot', [
  ['straw', 'STRAWBERRY YOGURT', 0.45, { bg: '#f8bbd0', fruit: '#e53935', pop: 0.6 }],
  ['vanilla', 'VANILLA YOGURT', 0.45, { bg: '#fff59d', fruit: '#e8d8a8' }],
  ['greek', 'GREEK STYLE', 0.99, { bg: '#ffffff', fruit: '#1e88e5', fg: '#1e4ea8', dims: [0.11, 0.08, 0.11], size: '500g', pop: 0.6 }],
  ['rhubarb', 'RHUBARB YOGURT', 0.45, { bg: '#f3c6d8', fruit: '#c2185b' }],
  ['toffee', 'TOFFEE YOGURT', 0.45, { bg: '#e8c890', fruit: '#8a4a10' }],
  ['cheese', 'MATURE CHEDDAR', 2.19, { bg: '#1e4ea8', fruit: '#ffc94a', fam: 'tray', dims: [0.16, 0.035, 0.1], size: '400g', pop: 0.7, brand: 'VALLEY SPIRE' }],
], { brand: 'MILBONA', size: '125g', dims: [0.068, 0.075, 0.068] });
add('meat', 'tray', [
  ['mince', 'BEEF MINCE 5% FAT', 2.49, { meat: 'mince', pop: 0.8 }],
  ['chicken', 'CHICKEN BREAST FILLETS', 3.29, { meat: 'chicken', pop: 0.9, tname: 'CHICKEN BREASTS' }],
  ['sausage', 'PORK SAUSAGES x8', 1.69, { meat: 'sausage', pop: 0.6 }],
  ['bacon', 'SMOKED BACK BACON', 1.59, { meat: 'bacon', dims: [0.22, 0.025, 0.14], pop: 0.6 }],
  ['steak', 'RUMP STEAK', 4.49, { meat: 'steak', brand: 'DELUXE' }],
  ['thighs', 'CHICKEN THIGHS', 2.29, { meat: 'thighs' }],
  ['burger', 'BEEF BURGERS x4', 2.19, { meat: 'burger' }],
  ['ham', 'HONEY ROAST HAM', 1.25, { meat: 'ham', dims: [0.15, 0.02, 0.16], brand: 'DULANO' }],
], { brand: 'BIRCHWOOD', size: '500g', dims: [0.2, 0.05, 0.15] });
// --- frozen
add('froze', 'pillow', [
  ['chips', 'CRINKLE CUT CHIPS', 1.49, { bg: '#ffd400', fg: '#c8102e', pic: 'fchips', size: '1.5kg', pop: 0.8 }],
  ['peas', 'GARDEN PEAS', 0.99, { bg: '#2e7d32', pic: 'fpeas', size: '1kg', pop: 0.6 }],
  ['nuggets', 'CHICKEN NUGGETS', 1.99, { bg: '#e8590c', pic: 'nuggets', size: '700g', pop: 0.8, brand: 'CHEF SELECT' }],
  ['veg', 'MIXED VEGETABLES', 0.99, { bg: '#1e88e5', pic: 'mixveg', size: '1kg' }],
  ['fish', 'FISH FINGERS x10', 1.49, { bg: '#1e4ea8', pic: 'fish', fam: 'box', dims: [0.2, 0.13, 0.04], size: '280g', pop: 0.7, brand: 'OCEAN SEA' }],
  ['pizza', 'PEPPERONI PIZZA', 1.29, { bg: '#c62828', pic: 'pizza', fam: 'box', dims: [0.27, 0.27, 0.035], size: '330g', pop: 0.8, brand: 'TRATTORIA ALFREDO' }],
  ['waffles', 'POTATO WAFFLES x12', 1.39, { bg: '#ff8a1f', pic: 'waffle', fam: 'box', dims: [0.2, 0.16, 0.045], size: '681g' }],
  ['ice', 'VANILLA ICE CREAM', 1.49, { bg: '#f8e8f0', fg: '#8a1a4a', pic: 'ice', fam: 'box', dims: [0.18, 0.1, 0.13], lie: false, size: '2L', pop: 0.6, brand: 'GELATELLI' }],
], { brand: 'HARVEST BASKET', dims: [0.22, 0.32, 0.06], lie: true });
// --- toiletries and household
add('toil', 'toil', [
  ['shampoo', 'SHAMPOO', 0.99, { bg: '#26a6d9', cap: '#ffffff', pop: 0.5 }],
  ['cond', 'CONDITIONER', 0.99, { bg: '#ec407a', cap: '#ffffff' }],
  ['gel', 'SHOWER GEL', 0.79, { bg: '#7e57c2', cap: '#ffd400', pop: 0.6 }],
  ['sport', 'SPORT SHOWER GEL', 0.79, { bg: '#1a1a1a', cap: '#e53935', brand: 'CIEN MEN' }],
  ['spray', 'AFRICA BODY SPRAY', 3.50, { bg: '#22324a', cap: '#22324a', fam: 'can', dims: [0.052, 0.17, 0.052], size: '150ml', fg: '#ff8a1f', brand: 'LYNX', tname: 'LYNX AFRICA' }],
  ['wash', 'HANDWASH', 0.69, { bg: '#f8f4ea', cap: '#2e7d32', fg: '#2e7d32', size: '250ml', dims: [0.075, 0.18, 0.05] }],
  ['paste', 'WHITENING TOOTHPASTE', 0.79, { bg: '#ffffff', fg: '#1e88e5', fam: 'box', dims: [0.19, 0.045, 0.04], size: '100ml', acc: '#e53935', pic: 'paste', brand: 'DENTALUX' }],
], { brand: 'CIEN', size: '250ml', dims: [0.07, 0.2, 0.045] });
add('clean', 'toil', [
  ['washup', 'WASHING UP LIQUID', 0.69, { bg: '#7cc242', cap: '#1e5aa8', dims: [0.075, 0.23, 0.045], size: '500ml', pop: 0.6 }],
  ['bleach', 'THICK BLEACH', 0.59, { bg: '#ffffff', cap: '#1e5aa8', fg: '#1e5aa8', dims: [0.09, 0.26, 0.06], size: '750ml' }],
  ['spray', 'MULTI SURFACE SPRAY', 1.09, { bg: '#ffd400', cap: '#1e5aa8', fg: '#1e4ea8', dims: [0.09, 0.26, 0.055], size: '750ml' }],
  ['caps', 'BIO WASHING CAPSULES', 3.99, { bg: '#1e4ea8', fg: '#ffd400', fam: 'box', dims: [0.2, 0.22, 0.11], pic: 'capsules', size: '30 WASHES', pop: 0.6, brand: 'FORMIL' }],
  ['tabs', 'DISHWASHER TABLETS', 2.99, { bg: '#0b8a8a', fam: 'box', dims: [0.21, 0.14, 0.11], pic: 'tabs', size: '40 TABS' }],
  ['softener', 'FABRIC CONDITIONER', 1.99, { bg: '#b388ff', cap: '#7e57c2', dims: [0.12, 0.27, 0.08], size: '1.3L', brand: 'FORMIL' }],
], { brand: 'W5', dims: [0.08, 0.24, 0.05] });
add('roll', 'pillow', [
  ['loo', 'TOILET ROLL 9 PACK', 3.49, { bg: '#1e88e5', rolls: [3, 3], pop: 0.8, dims: [0.33, 0.11, 0.33] }],
  ['quilt', 'QUILTED TOILET ROLL 4', 1.89, { bg: '#7e57c2', rolls: [2, 2], dims: [0.22, 0.11, 0.22] }],
  ['kitchen', 'KITCHEN ROLL 2 PACK', 1.99, { bg: '#2e7d32', rolls: [2, 1], dims: [0.24, 0.24, 0.12], pop: 0.6 }],
  ['tissue', 'MANSIZE TISSUES', 1.09, { bg: '#22324a', fam: 'box', dims: [0.26, 0.09, 0.13], pic: 'tissue' }],
], { brand: 'FLORALYS', size: '', dims: [0.33, 0.11, 0.33] });
// --- the middle aisle (this week's special buys)
add('buy', 'box', [
  ['fryer', 'AIR FRYER 4.2L', 39.99, { bg: '#263238', pic: 'fryer', brand: 'SILVERCREST' }],
  ['washer', 'PRESSURE WASHER', 59.99, { bg: '#ffd400', fg: '#111', pic: 'washer', brand: 'PARKSIDE', dims: [0.36, 0.42, 0.26] }],
  ['snorkel', 'SNORKEL SET', 9.99, { bg: '#00acc1', pic: 'snorkel', brand: 'CRIVIT', dims: [0.3, 0.22, 0.12] }],
  ['mask', 'WELDING MASK', 14.99, { bg: '#424242', pic: 'mask', brand: 'PARKSIDE', dims: [0.3, 0.3, 0.2] }],
  ['blanket', 'HEATED THROW', 29.99, { bg: '#8d6e63', pic: 'blanket', brand: 'SILVERCREST', dims: [0.38, 0.3, 0.14] }],
  ['drill', 'CORDLESS DRILL SET', 24.99, { bg: '#2e7d32', pic: 'drill', brand: 'PARKSIDE', dims: [0.36, 0.3, 0.12] }],
  ['cooker', 'SLOW COOKER 3.5L', 19.99, { bg: '#c62828', pic: 'cooker', brand: 'SILVERCREST' }],
  ['goggles', 'SKI GOGGLES', 12.99, { bg: '#1e4ea8', pic: 'goggles', brand: 'CRIVIT', dims: [0.22, 0.14, 0.12] }],
  ['pool', 'PADDLING POOL', 7.99, { bg: '#29b6f6', pic: 'pool', brand: 'PLAYTIVE', dims: [0.34, 0.24, 0.14] }],
  ['toastie', 'SANDWICH TOASTER', 12.99, { bg: '#f4f4f2', fg: '#22324a', pic: 'toastie', brand: 'SILVERCREST', dims: [0.3, 0.14, 0.28] }],
  ['blower', 'LEAF BLOWER', 34.99, { bg: '#2e7d32', pic: 'blower', brand: 'PARKSIDE', dims: [0.42, 0.3, 0.2] }],
  ['spa', 'FOOT SPA', 17.99, { bg: '#7e57c2', pic: 'spa', brand: 'SILVERCREST', dims: [0.38, 0.22, 0.3] }],
], { brand: 'SILVERCREST', size: '', dims: [0.38, 0.32, 0.3], pop: 0.3 });
// fresh produce: tickets only (the produce itself is real: supermarket.js)
export const PRODUCE = { apple: ['BRAEBURN APPLES', 0.39, 'each'], orange: ['ORANGES', 0.35, 'each'], pear: ['CONFERENCE PEARS', 0.39, 'each'],
  tomato: ['VINE TOMATOES', 0.25, 'each'], pepper: ['RED PEPPERS', 0.55, 'each'], banana: ['BANANAS', 0.17, 'each'], cucumber: ['CUCUMBER', 0.59, 'each'],
  carrot: ['CARROTS LOOSE', 0.06, 'each'], broccoli: ['BROCCOLI', 0.59, 'each'], cauliflower: ['CAULIFLOWER', 0.89, 'each'], celery: ['CELERY', 0.69, 'each'], sprout: ['SPROUTS', 0.05, 'each'] };

for (const d of C) { d.fam = d.fam || 'box'; d.price = d.price || 1; }
export const DESIGNS = C;
export const BY_KEY = new Map(C.map(d => [d.key, d]));
export const CATS = {}; for (const d of C) (CATS[d.cat] = CATS[d.cat] || []).push(d);
// the shapes: their class decides how their patch is laid out (box: front + sides; round: unrolled)
export const FAMS = { box: 'box', bag: 'box', bar: 'box', pillow: 'box', tray: 'box', loaf: 'box', tin: 'round', can: 'round', jar: 'round', pot: 'round', tube: 'round', bottle: 'round', wine: 'round', milk: 'round', toil: 'round' };
export const FRONT = 0.75;      // (the front's share of a box-class patch)

export const money = (p) => p < 1 ? Math.round(p * 100) + 'p' : '£' + p.toFixed(2);
const deal = (p) => Number.isInteger(p) ? '£' + p : money(p);      // (a multibuy in whole pounds: "2 FOR £2", as the shops write it)
// the price a ticket shows, and a promotion's line ("2 FOR £2", "LIDL PLUS £1.49")
export function priceLines(d) {
  if (d.multi) return { main: money(d.price), promo: d.multi[0] + ' FOR ' + deal(d.multi[1]), kind: 'multi' };
  if (d.plus) return { main: money(d.price), promo: money(d.plus), kind: 'plus' };
  return { main: money(d.price), promo: null, kind: null };
}
const unitPrice = (d) => { const m = /^([\d.]+)\s*(kg|g|ml|L|cl)$/.exec(d.size || ''); if (!m) return d.cat === 'buy' ? '' : 'PER PACK';
  let q = +m[1], u = m[2]; if (u === 'g') { q /= 1000; u = 'kg'; } if (u === 'ml') { q /= 1000; u = 'L'; } if (u === 'cl') { q /= 100; u = 'L'; }
  if (d.cat === 'can' || d.cat === 'bottle' || d.cat === 'milk') return money(d.price / q) + ' PER LITRE';
  return u === 'L' ? money(d.price / q) + ' PER LITRE' : money(d.price / q) + ' PER KG'; };

// ---------------------------------------------------------------- drawing helpers
export const FITLOG = [];      // every bit of text on a pack or a ticket: did it fit its space at a size you can read? (tests/shopsigns)
const NAME_PX = 10;      // (a pack's name: the size it's started at, at least, when there's room: tests/shopsigns wants 9 or more)
const SANS = '"Arial Black", Impact, "Helvetica Neue", Arial, sans-serif', NARROW = '"Arial Narrow", "Helvetica Neue", Arial, sans-serif', SERIF = 'Georgia, "Times New Roman", serif';
// (how far down it has to come, near enough, in one go: a word's as wide as it's tall. Then half a pixel at a time from just above that, as ever: a step at a time all the way was most of the half a second all this takes)
const down = (px, k, min) => { const n = k < 1 ? Math.floor(px * (1 - k) / 0.5) - 2 : 0; return n > 0 && px - n * 0.5 > min ? px - n * 0.5 : px; };
function T(g, s, cx, cy, maxW, size, col, { w = 900, f = SANS, rot = 0, min = 5, al = 'center', where = '' } = {}) {
  let px = size; g.font = `${w} ${px}px ${f}`; { const m = g.measureText(s).width, to = down(px, maxW / m, min); if (to !== px) { px = to; g.font = `${w} ${px}px ${f}`; } }
  while (g.measureText(s).width > maxW && px > min) { px -= 0.5; g.font = `${w} ${px}px ${f}`; }
  const fits = g.measureText(s).width <= maxW + 0.5; FITLOG.push({ text: s, where, fits, px });
  g.save(); g.translate(cx, cy); g.rotate(rot); g.fillStyle = col; g.textAlign = al; g.textBaseline = 'middle'; g.fillText(s, 0, 0); g.restore();
  return px;
}
// words on up to `lines` lines, only ever broken between words, as big as fits (never cut off: it says so in FITLOG if not)
// (floor: start at least this big when the space is tall enough for a line of it; the fit still shrinks it if it must)
function TW(g, s, x, y, maxW, maxH, size, col, { w = 900, f = SANS, lines = 2, min = 5, al = 'left', where = '', gap = 1.08, floor = 0 } = {}) {
  const words = s.split(' '); size = Math.max(size, Math.min(floor, maxH / gap)); g.font = `${w} ${size}px ${f}`; const from = down(size, Math.min(maxW / Math.max(...words.map(q => g.measureText(q).width)), maxW * lines / g.measureText(words.join('')).width), min);
  for (let px = from; px >= min; px -= 0.5) {
    g.font = `${w} ${px}px ${f}`; const out = []; let line = '';
    for (const wd of words) { const t = line ? line + ' ' + wd : wd; if (g.measureText(t).width > maxW && line) { out.push(line); line = wd; } else line = t; }
    out.push(line);
    if (out.length <= lines && out.every(l => g.measureText(l).width <= maxW) && out.length * px * gap <= maxH) {
      g.fillStyle = col; g.textAlign = al; g.textBaseline = 'middle'; const x0 = al === 'center' ? x + maxW / 2 : x;
      out.forEach((l, i) => g.fillText(l, x0, y + (maxH - out.length * px * gap) / 2 + px * gap * (i + 0.5)));
      FITLOG.push({ text: s, where, fits: true, px }); return px;
    }
  }
  FITLOG.push({ text: s, where, fits: false, px: min }); return 0;
}
const rr = (g, x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); };
const fillRR = (g, c, x, y, w, h, r) => { g.fillStyle = c; rr(g, x, y, w, h, r); g.fill(); };
const disc = (g, c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
const ell = (g, c, x, y, rx, ry, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a, 0, Math.PI * 2); g.fill(); };
const shade = (hex, k) => { const c = new THREE.Color(hex); if (k < 0) c.multiplyScalar(1 + k); else c.lerp(new THREE.Color(1, 1, 1), k); return '#' + c.getHexString(); };
const lum = (hex) => { const c = new THREE.Color(hex); return 0.3 * c.r + 0.59 * c.g + 0.11 * c.b; };
const ink = (bg) => lum(bg) > 0.6 ? '#1a1a1a' : '#ffffff';
let _s = 1; onReseed(() => { _s = 1; }); const rnd = () => (_s = (_s * 16807) % 2147483647) / 2147483647;
function barcode(g, x, y, w, h) {
  g.fillStyle = '#fff'; g.fillRect(x - 1.5, y - 1.5, w + 3, h + 5);
  g.fillStyle = '#111'; for (let p = x; p < x + w - 1;) { const bw = rnd() < 0.6 ? 0.7 : 1.4; g.fillRect(p, y, bw, h); p += bw + (rnd() < 0.5 ? 0.7 : 1.4); }
  g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x, y + h + 1, w, 1);
}
const lines = (g, x, y, w, n, col = 'rgba(0,0,0,0.45)', step = 2.6) => { g.fillStyle = col; for (let i = 0; i < n; i++) g.fillRect(x, y + i * step, w * (0.55 + ((i * 7) % 5) * 0.09), 1); };
function nutrition(g, x, y, w, h) {      // a back-of-pack panel: the table and its rules, the barcode under it
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(x, y, w, h * 0.55); g.fillStyle = '#222'; g.fillRect(x + 2, y + 2, w - 4, Math.max(1.5, h * 0.05));
  for (let i = 1; i < 7; i++) g.fillRect(x + 2, y + h * 0.08 + i * h * 0.065, w - 4, 0.7);
  if (h > 30) barcode(g, x + w * 0.12, y + h * 0.64, w * 0.76, h * 0.16);
}
function recycle(g, x, y, r, col = 'rgba(255,255,255,0.85)') { g.strokeStyle = col; g.lineWidth = Math.max(0.8, r * 0.25); g.beginPath(); g.arc(x, y, r, 0.4, 5.6); g.stroke(); }
function flash(g, text, cx, cy, r, bg = '#ffd400', fg = '#c8102e') {      // a starburst with a word or two in it
  g.fillStyle = bg; g.beginPath(); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, rr2 = i % 2 ? r * 0.8 : r; g.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2); } g.closePath(); g.fill();
  TW(g, text, cx - r * 0.66, cy - r * 0.55, r * 1.32, r * 1.1, r * 0.42, fg, { lines: 2, al: 'center', where: 'flash' });
}
function crinkle(g, x, y, w, h, n = 7) {      // film catching the light: soft diagonal highlights
  for (let i = 0; i < n; i++) { const cx = x + rnd() * w, cy = y + rnd() * h, L = w * (0.15 + rnd() * 0.3), a = -0.7 + rnd() * 1.4;
    g.save(); g.translate(cx, cy); g.rotate(a); const gr = g.createLinearGradient(0, -2, 0, 2); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0.08)'); g.fillStyle = gr; g.fillRect(-L / 2, -2, L, 4); g.restore(); }
}

// ---------------------------------------------------------------- the pictures on the packs
const PICS = {
  flakes(g, x, y, w, h, d) { bowl(g, x, y, w, h, () => { for (let i = 0; i < 26; i++) ell(g, i % 3 ? d.acc : shade(d.acc, -0.25), x + w * (0.22 + rnd() * 0.56), y + h * (0.3 + rnd() * 0.22), w * 0.07, h * 0.035, rnd() * 3); }); },
  fruitflakes(g, x, y, w, h, d) { PICS.flakes(g, x, y, w, h, d); for (let i = 0; i < 6; i++) disc(g, ['#c8102e', '#5a1a5a', '#e8a020'][i % 3], x + w * (0.25 + rnd() * 0.5), y + h * (0.3 + rnd() * 0.15), w * 0.035); },
  puffs(g, x, y, w, h, d) { bowl(g, x, y, w, h, () => { for (let i = 0; i < 34; i++) disc(g, i % 4 ? '#6a3a1a' : '#8a5a2a', x + w * (0.22 + rnd() * 0.56), y + h * (0.28 + rnd() * 0.24), w * 0.035); }); },
  loops(g, x, y, w, h, d) { bowl(g, x, y, w, h, () => { for (let i = 0; i < 20; i++) { g.strokeStyle = i % 2 ? d.acc : shade(d.acc, 0.2); g.lineWidth = w * 0.025; g.beginPath(); g.arc(x + w * (0.24 + rnd() * 0.52), y + h * (0.3 + rnd() * 0.2), w * 0.04, 0, 7); g.stroke(); } }); },
  wheat(g, x, y, w, h, d) { bowl(g, x, y, w, h, () => { for (let i = 0; i < 3; i++) { fillRR(g, '#d8a868', x + w * (0.26 + i * 0.17), y + h * 0.3, w * 0.15, h * 0.2, 3); g.fillStyle = 'rgba(120,70,20,0.4)'; for (let j = 0; j < 5; j++) g.fillRect(x + w * (0.27 + i * 0.17), y + h * (0.32 + j * 0.035), w * 0.13, 0.8); } }); },
  granola(g, x, y, w, h, d) { bowl(g, x, y, w, h, () => { for (let i = 0; i < 40; i++) ell(g, ['#c8862a', '#a8641a', '#e8b860', '#6a2a5a'][i % 4], x + w * (0.22 + rnd() * 0.56), y + h * (0.28 + rnd() * 0.24), w * 0.03, h * 0.02, rnd() * 3); }); },
  chips(g, x, y, w, h, d) { for (let i = 0; i < 9; i++) ell(g, i % 2 ? '#f2c14e' : '#e8a838', x + w * (0.18 + (i % 5) * 0.16), y + h * (0.55 + Math.floor(i / 5) * 0.12), w * 0.11, h * 0.06, i); },
  tortilla(g, x, y, w, h) { for (let i = 0; i < 7; i++) { const cx = x + w * (0.2 + (i % 4) * 0.2), cy = y + h * (0.55 + Math.floor(i / 4) * 0.13); g.fillStyle = i % 2 ? '#f2b84e' : '#e0a030'; g.beginPath(); g.moveTo(cx, cy - h * 0.08); g.lineTo(cx + w * 0.1, cy + h * 0.05); g.lineTo(cx - w * 0.1, cy + h * 0.05); g.fill(); } },
  worms(g, x, y, w, h) { for (let i = 0; i < 6; i++) { g.strokeStyle = ['#e53935', '#ffd400', '#43a047', '#1e88e5'][i % 4]; g.lineWidth = w * 0.06; g.lineCap = 'round'; g.beginPath(); const cy = y + h * (0.5 + (i % 3) * 0.1); g.moveTo(x + w * 0.2, cy); g.bezierCurveTo(x + w * 0.4, cy - h * 0.08, x + w * 0.55, cy + h * 0.08, x + w * 0.8, cy - h * 0.02); g.stroke(); } },
  babies(g, x, y, w, h) { for (let i = 0; i < 8; i++) { const c = ['#e53935', '#ffd400', '#43a047', '#8e24aa', '#ff9800'][i % 5], cx = x + w * (0.2 + (i % 4) * 0.2), cy = y + h * (0.52 + Math.floor(i / 4) * 0.14); disc(g, c, cx, cy - h * 0.03, w * 0.04); ell(g, c, cx, cy + h * 0.02, w * 0.05, h * 0.045); } },
  colas(g, x, y, w, h) { for (let i = 0; i < 8; i++) { const cx = x + w * (0.2 + (i % 4) * 0.2), cy = y + h * (0.52 + Math.floor(i / 4) * 0.15); ell(g, '#8a4a1a', cx, cy + h * 0.02, w * 0.05, h * 0.045); fillRR(g, '#c87a3a', cx - w * 0.02, cy - h * 0.06, w * 0.04, h * 0.06, 2); } },
  stars(g, x, y, w, h) { for (let i = 0; i < 7; i++) { const cx = x + w * (0.2 + (i % 4) * 0.2), cy = y + h * (0.52 + Math.floor(i / 4) * 0.15), r = w * 0.07; g.fillStyle = ['#7cb342', '#ffd400', '#ff7043'][i % 3]; g.beginPath(); for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, q = k % 2 ? r * 0.45 : r; g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } g.fill(); } },
  mallows(g, x, y, w, h) { for (let i = 0; i < 8; i++) fillRR(g, i % 2 ? '#ffffff' : '#f8bbd0', x + w * (0.15 + (i % 4) * 0.18), y + h * (0.5 + Math.floor(i / 4) * 0.15), w * 0.14, h * 0.1, 4); },
  mints(g, x, y, w, h) { for (let i = 0; i < 8; i++) { const cx = x + w * (0.2 + (i % 4) * 0.2), cy = y + h * (0.55 + Math.floor(i / 4) * 0.13); disc(g, '#ffffff', cx, cy, w * 0.07); g.strokeStyle = '#bcd'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, w * 0.05, 0, 7); g.stroke(); } },
  rice(g, x, y, w, h) { for (let i = 0; i < 60; i++) ell(g, '#f4f1e6', x + w * (0.15 + rnd() * 0.7), y + h * (0.45 + rnd() * 0.3), w * 0.025, h * 0.008, rnd() * 3); },
  fusilli(g, x, y, w, h) { for (let i = 0; i < 16; i++) { const cx = x + w * (0.18 + (i % 4) * 0.21), cy = y + h * (0.42 + Math.floor(i / 4) * 0.09); g.save(); g.translate(cx, cy); g.rotate(i); g.fillStyle = '#e7c46a'; g.fillRect(-w * 0.07, -h * 0.012, w * 0.14, h * 0.024); g.fillStyle = 'rgba(160,110,30,0.6)'; for (let k = -2; k <= 2; k++) g.fillRect(k * w * 0.025, -h * 0.012, 1, h * 0.024); g.restore(); } },
  penne(g, x, y, w, h) { for (let i = 0; i < 16; i++) { const cx = x + w * (0.18 + (i % 4) * 0.21), cy = y + h * (0.42 + Math.floor(i / 4) * 0.09); g.save(); g.translate(cx, cy); g.rotate(i * 0.7); g.fillStyle = '#e8c060'; g.beginPath(); g.moveTo(-w * 0.07, -h * 0.015); g.lineTo(w * 0.05, -h * 0.015); g.lineTo(w * 0.07, h * 0.015); g.lineTo(-w * 0.05, h * 0.015); g.fill(); g.restore(); } },
  spaghetti(g, x, y, w, h) { g.fillStyle = '#e8c870'; for (let i = 0; i < 14; i++) g.fillRect(x + w * (0.2 + i * 0.043), y + h * 0.3, w * 0.018, h * 0.45); },
  farfalle(g, x, y, w, h) { for (let i = 0; i < 12; i++) { const cx = x + w * (0.2 + (i % 3) * 0.3), cy = y + h * (0.42 + Math.floor(i / 3) * 0.1); g.fillStyle = '#ecc868'; g.beginPath(); g.moveTo(cx - w * 0.1, cy - h * 0.03); g.lineTo(cx + w * 0.1, cy + h * 0.03); g.lineTo(cx + w * 0.1, cy - h * 0.03); g.lineTo(cx - w * 0.1, cy + h * 0.03); g.fill(); } },
  beans(g, x, y, w, h) { ell(g, '#ffffff', x + w / 2, y + h * 0.55, w * 0.42, h * 0.28); for (let i = 0; i < 22; i++) ell(g, '#e8661a', x + w * (0.25 + rnd() * 0.5), y + h * (0.45 + rnd() * 0.2), w * 0.04, h * 0.05, rnd() * 3); },
  soup(g, x, y, w, h) { ell(g, '#ffffff', x + w / 2, y + h * 0.55, w * 0.42, h * 0.3); ell(g, '#d8341a', x + w / 2, y + h * 0.52, w * 0.34, h * 0.2); ell(g, 'rgba(255,240,220,0.7)', x + w * 0.45, y + h * 0.5, w * 0.08, h * 0.04); },
  toms(g, x, y, w, h) { for (let i = 0; i < 3; i++) { disc(g, '#d32f2f', x + w * (0.3 + i * 0.2), y + h * 0.55, h * 0.18); ell(g, '#2e7d32', x + w * (0.3 + i * 0.2), y + h * 0.4, w * 0.04, h * 0.04); } },
  corn(g, x, y, w, h) { for (let i = 0; i < 26; i++) disc(g, i % 2 ? '#ffd400' : '#f2c000', x + w * (0.25 + (i % 6) * 0.1), y + h * (0.4 + Math.floor(i / 6) * 0.09), h * 0.045); },
  hoops(g, x, y, w, h) { ell(g, '#ffffff', x + w / 2, y + h * 0.55, w * 0.42, h * 0.28); for (let i = 0; i < 18; i++) { g.strokeStyle = '#f08030'; g.lineWidth = 2; g.beginPath(); g.arc(x + w * (0.25 + rnd() * 0.5), y + h * (0.45 + rnd() * 0.2), h * 0.05, 0, 7); g.stroke(); } },
  peas(g, x, y, w, h, d) { for (let i = 0; i < 20; i++) disc(g, d.acc, x + w * (0.25 + (i % 5) * 0.12), y + h * (0.4 + Math.floor(i / 5) * 0.1), h * 0.055); },
  ravioli(g, x, y, w, h) { for (let i = 0; i < 6; i++) fillRR(g, '#f0c890', x + w * (0.22 + (i % 3) * 0.2), y + h * (0.4 + Math.floor(i / 3) * 0.2), w * 0.16, h * 0.17, 3); ell(g, 'rgba(200,40,20,0.6)', x + w / 2, y + h * 0.62, w * 0.3, h * 0.12); },
  pud(g, x, y, w, h) { ell(g, '#ffffff', x + w / 2, y + h * 0.55, w * 0.42, h * 0.28); ell(g, '#f4ecd0', x + w / 2, y + h * 0.53, w * 0.34, h * 0.18); disc(g, '#c8102e', x + w * 0.55, y + h * 0.48, h * 0.06); },
  fchips(g, x, y, w, h) { for (let i = 0; i < 14; i++) { g.save(); g.translate(x + w * (0.25 + rnd() * 0.5), y + h * (0.45 + rnd() * 0.25)); g.rotate(rnd() * 3); fillRR(g, '#f4c850', -w * 0.12, -h * 0.025, w * 0.24, h * 0.05, 2); g.restore(); } },
  fpeas(g, x, y, w, h) { for (let i = 0; i < 40; i++) disc(g, i % 3 ? '#5aac3a' : '#3a8a2a', x + w * (0.2 + rnd() * 0.6), y + h * (0.42 + rnd() * 0.3), h * 0.035); },
  nuggets(g, x, y, w, h) { for (let i = 0; i < 8; i++) ell(g, i % 2 ? '#d8902a' : '#c8781a', x + w * (0.22 + (i % 4) * 0.18), y + h * (0.5 + Math.floor(i / 4) * 0.15), w * 0.08, h * 0.06, i); },
  mixveg(g, x, y, w, h) { for (let i = 0; i < 36; i++) { const c = ['#5aac3a', '#ff8a1f', '#ffd400', '#5aac3a'][i % 4]; if (i % 4 === 1) fillRR(g, c, x + w * (0.2 + rnd() * 0.6), y + h * (0.42 + rnd() * 0.3), w * 0.05, h * 0.04, 1); else disc(g, c, x + w * (0.2 + rnd() * 0.6), y + h * (0.42 + rnd() * 0.3), h * 0.03); } },
  fish(g, x, y, w, h) { for (let i = 0; i < 4; i++) fillRR(g, '#e89a3a', x + w * (0.2 + i * 0.15), y + h * 0.45, w * 0.11, h * 0.35, 3); ell(g, '#ffd400', x + w * 0.85, y + h * 0.7, w * 0.07, h * 0.12); },
  pizza(g, x, y, w, h) { disc(g, '#e8b060', x + w * 0.5, y + h * 0.58, Math.min(w, h) * 0.34); disc(g, '#d84315', x + w * 0.5, y + h * 0.58, Math.min(w, h) * 0.29); for (let i = 0; i < 9; i++) disc(g, '#8a1a12', x + w * (0.35 + rnd() * 0.3), y + h * (0.45 + rnd() * 0.25), Math.min(w, h) * 0.04); },
  waffle(g, x, y, w, h) { for (let i = 0; i < 3; i++) { fillRR(g, '#e8a030', x + w * (0.18 + i * 0.22), y + h * 0.45, w * 0.18, h * 0.3, 3); g.strokeStyle = '#b87018'; g.lineWidth = 1; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(x + w * (0.18 + i * 0.22 + k * 0.045), y + h * 0.45); g.lineTo(x + w * (0.18 + i * 0.22 + k * 0.045), y + h * 0.75); g.stroke(); } } },
  ice(g, x, y, w, h) { for (let i = 0; i < 3; i++) disc(g, ['#fff8e0', '#f8d0d8', '#6a3a1a'][i], x + w * (0.35 + i * 0.15), y + h * (0.55 - (i % 2) * 0.08), h * 0.16); fillRR(g, '#e0b070', x + w * 0.42, y + h * 0.62, w * 0.16, h * 0.2, 2); },
  capsules(g, x, y, w, h) { for (let i = 0; i < 6; i++) { const cx = x + w * (0.25 + (i % 3) * 0.25), cy = y + h * (0.5 + Math.floor(i / 3) * 0.18); ell(g, '#1e88e5', cx, cy, w * 0.09, h * 0.07); ell(g, '#ffd400', cx - w * 0.02, cy - h * 0.01, w * 0.04, h * 0.035); ell(g, '#e53935', cx + w * 0.03, cy + h * 0.015, w * 0.03, h * 0.025); } },
  tabs(g, x, y, w, h) { for (let i = 0; i < 6; i++) { const cx = x + w * (0.25 + (i % 3) * 0.25), cy = y + h * (0.5 + Math.floor(i / 3) * 0.2); fillRR(g, '#ffffff', cx - w * 0.08, cy - h * 0.08, w * 0.16, h * 0.16, 3); disc(g, '#1e88e5', cx, cy, h * 0.05); } },
  paste(g, x, y, w, h, d) { fillRR(g, '#ffffff', x + w * 0.1, y + h * 0.35, w * 0.6, h * 0.3, 4); fillRR(g, d.acc, x + w * 0.7, y + h * 0.4, w * 0.12, h * 0.2, 2); },
  tissue(g, x, y, w, h) { fillRR(g, '#ffffff', x + w * 0.3, y + h * 0.15, w * 0.4, h * 0.2, 6); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x + w * 0.4, y + h * 0.2); g.quadraticCurveTo(x + w * 0.5, y - h * 0.05, x + w * 0.62, y + h * 0.18); g.fill(); },
  // the middle aisle's goods, as a photo of the thing on its box
  fryer(g, x, y, w, h) { fillRR(g, '#1a1a1a', x + w * 0.28, y + h * 0.3, w * 0.44, h * 0.5, 8); fillRR(g, '#333', x + w * 0.32, y + h * 0.55, w * 0.36, h * 0.2, 4); disc(g, '#e53935', x + w * 0.5, y + h * 0.4, h * 0.04); },
  washer(g, x, y, w, h) { fillRR(g, '#ffd400', x + w * 0.2, y + h * 0.35, w * 0.35, h * 0.4, 6); disc(g, '#222', x + w * 0.3, y + h * 0.76, h * 0.06); g.strokeStyle = '#222'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + w * 0.55, y + h * 0.5); g.lineTo(x + w * 0.85, y + h * 0.3); g.stroke(); },
  snorkel(g, x, y, w, h) { ell(g, '#00838f', x + w * 0.4, y + h * 0.55, w * 0.2, h * 0.15); ell(g, '#b2ebf2', x + w * 0.4, y + h * 0.55, w * 0.14, h * 0.1); fillRR(g, '#ffd400', x + w * 0.65, y + h * 0.25, w * 0.05, h * 0.45, 3); },
  mask(g, x, y, w, h) { fillRR(g, '#222', x + w * 0.3, y + h * 0.25, w * 0.4, h * 0.55, 14); fillRR(g, '#2e7d32', x + w * 0.38, y + h * 0.4, w * 0.24, h * 0.12, 2); },
  blanket(g, x, y, w, h) { for (let i = 0; i < 5; i++) fillRR(g, i % 2 ? '#d7ccc8' : '#a1887f', x + w * 0.2, y + h * (0.3 + i * 0.1), w * 0.6, h * 0.09, 3); fillRR(g, '#333', x + w * 0.7, y + h * 0.75, w * 0.1, h * 0.06, 2); },
  drill(g, x, y, w, h) { fillRR(g, '#2e7d32', x + w * 0.25, y + h * 0.3, w * 0.4, h * 0.18, 6); fillRR(g, '#1a1a1a', x + w * 0.35, y + h * 0.45, w * 0.12, h * 0.3, 4); g.fillStyle = '#9aa0a6'; g.fillRect(x + w * 0.65, y + h * 0.37, w * 0.15, h * 0.04); },
  cooker(g, x, y, w, h) { ell(g, '#c62828', x + w * 0.5, y + h * 0.6, w * 0.3, h * 0.2); ell(g, '#ddd', x + w * 0.5, y + h * 0.42, w * 0.28, h * 0.07); disc(g, '#222', x + w * 0.5, y + h * 0.36, h * 0.03); },
  goggles(g, x, y, w, h) { fillRR(g, '#ff8a1f', x + w * 0.22, y + h * 0.38, w * 0.56, h * 0.26, 12); fillRR(g, '#222', x + w * 0.15, y + h * 0.47, w * 0.7, h * 0.07, 3); },
  pool(g, x, y, w, h) { ell(g, '#1e88e5', x + w * 0.5, y + h * 0.6, w * 0.34, h * 0.18); ell(g, '#b3e5fc', x + w * 0.5, y + h * 0.58, w * 0.26, h * 0.11); disc(g, '#ffd400', x + w * 0.4, y + h * 0.56, h * 0.04); },
  toastie(g, x, y, w, h) { fillRR(g, '#e8e8e8', x + w * 0.25, y + h * 0.35, w * 0.5, h * 0.35, 8); fillRR(g, '#333', x + w * 0.3, y + h * 0.5, w * 0.4, h * 0.05, 2); },
  blower(g, x, y, w, h) { fillRR(g, '#2e7d32', x + w * 0.2, y + h * 0.4, w * 0.3, h * 0.25, 6); g.fillStyle = '#333'; g.fillRect(x + w * 0.5, y + h * 0.48, w * 0.35, h * 0.08); for (let i = 0; i < 4; i++) ell(g, ['#e8a020', '#c8590c', '#8a6a1a'][i % 3], x + w * (0.75 + i * 0.05), y + h * (0.3 + i * 0.06), w * 0.04, h * 0.03, i); },
  spa(g, x, y, w, h) { fillRR(g, '#ede7f6', x + w * 0.22, y + h * 0.45, w * 0.56, h * 0.3, 10); for (let i = 0; i < 6; i++) disc(g, '#b388ff', x + w * (0.3 + i * 0.08), y + h * 0.55, h * 0.02); },
};
function bowl(g, x, y, w, h, fill) {      // a cereal bowl with milk, what's in it, a spoon
  ell(g, '#ffffff', x + w / 2, y + h * 0.42, w * 0.36, h * 0.09); fill(); g.fillStyle = '#e8e8ea'; g.beginPath(); g.ellipse(x + w / 2, y + h * 0.42, w * 0.36, h * 0.16, 0, 0, Math.PI); g.fill();
  g.strokeStyle = '#c8ccd0'; g.lineWidth = Math.max(1, w * 0.02); g.beginPath(); g.moveTo(x + w * 0.62, y + h * 0.36); g.lineTo(x + w * 0.86, y + h * 0.18); g.stroke();
}

// ---------------------------------------------------------------- the painters (one per shape)
// each paints its design into a patch W x H (a canvas of its own): box class -> front [0, fw) and sides [fw, W)
const P = {};
function frontTop(g, d, fw, H, { band = true } = {}) {      // the brand, the name, the size: how most packs are laid out
  const fg = d.fg || ink(d.bg); if (band) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(0, H * 0.035, fw, H * 0.12); }
  T(g, d.brand, fw / 2, H * 0.095, fw * 0.86, H * 0.09, d.brand === 'MONSTER' ? '#7cff3a' : fg, { where: d.key + ' brand' });
  TW(g, d.name, fw * 0.07, H * 0.16, fw * 0.86, H * 0.17, H * 0.085, fg, { lines: 2, al: 'center', floor: NAME_PX, where: d.key + ' name' });
}
function sideBrand(g, s, x0, sw, H, col, key) {      // the brand up a box's side (across it on a squat box), if it fits there
  const across = sw > H * 0.5, maxW = across ? sw * 0.8 : H * 0.3, px = across ? Math.min(H * 0.12, sw * 0.2) : sw * 0.5;
  g.font = `900 5px ${SANS}`; if (px < 5 || g.measureText(s).width > maxW) return;      // (a pack too small for it goes without)
  T(g, s, x0 + sw / 2, H * 0.2, maxW, px, col, { rot: across ? 0 : -Math.PI / 2, where: key + ' side' });
}
P.box = (g, d, W, H, fw) => {
  const fg = d.fg || ink(d.bg);
  g.fillStyle = d.bg; g.fillRect(0, 0, W, H);
  const gr = g.createLinearGradient(0, 0, fw, H); gr.addColorStop(0, 'rgba(255,255,255,0.14)'); gr.addColorStop(1, 'rgba(0,0,0,0.12)'); g.fillStyle = gr; g.fillRect(0, 0, fw, H);
  const long = fw > H * 2.5;      // (a long, low box, toothpaste's: the brand at one end, the name along the rest)
  if (long) { T(g, d.brand, fw * 0.2, H * 0.5, fw * 0.34, H * 0.42, fg, { where: d.key + ' brand' }); TW(g, d.name, fw * 0.4, H * 0.1, fw * 0.56, H * 0.8, H * 0.36, fg, { lines: 2, al: 'center', floor: NAME_PX, where: d.key + ' name' }); }
  else frontTop(g, d, fw, H);
  if (d.pic && PICS[d.pic] && !long) PICS[d.pic](g, 0, H * 0.18, fw, H * 0.72, d);
  if (d.size && !long) { fillRR(g, 'rgba(255,255,255,0.88)', fw * 0.06, H * 0.86, fw * 0.36, H * 0.09, 3); T(g, d.size, fw * 0.24, H * 0.905, fw * 0.32, H * 0.06, '#222', { w: 700, f: NARROW, where: d.key + ' size' }); }
  if (d.joke) flash(g, d.joke, fw * 0.78, H * 0.78, Math.min(fw, H) * 0.17); else if (d.cat === 'buy') { fillRR(g, '#ffd400', fw * 0.62, H * 0.84, fw * 0.32, H * 0.11, 3); T(g, 'NEW', fw * 0.78, H * 0.895, fw * 0.28, H * 0.08, '#c8102e', { where: d.key + ' new' }); }
  recycle(g, fw * 0.92, H * 0.95, Math.min(fw, H) * 0.025, fg);
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, fw - 1, H - 1);
  // the side: the pack's colour, the nutrition table and barcode, the brand up the side
  g.fillStyle = shade(d.bg, -0.08); g.fillRect(fw, 0, W - fw, H);
  if (W - fw > 14) { nutrition(g, fw + (W - fw) * 0.1, H * 0.38, (W - fw) * 0.8, H * 0.6); sideBrand(g, d.brand, fw, W - fw, H, fg, d.key); }
  if (d.cat === 'cereal') { g.strokeStyle = 'rgba(0,0,0,0.3)'; g.setLineDash([3, 2]); g.beginPath(); g.moveTo(3, H * 0.025); g.lineTo(fw - 3, H * 0.025); g.stroke(); g.setLineDash([]); }      // (the lid's fold)
};
P.bag = (g, d, W, H, fw) => {
  const fg = d.fg || ink(d.bg);
  g.fillStyle = d.bg; g.fillRect(0, 0, W, H);
  const gr = g.createRadialGradient(fw * 0.4, H * 0.4, 2, fw * 0.5, H * 0.5, fw); gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(0,0,0,0.15)'); g.fillStyle = gr; g.fillRect(0, 0, fw, H);
  // crimped seals top and bottom
  g.fillStyle = 'rgba(0,0,0,0.22)'; for (let x = 0; x < fw; x += 3) { g.fillRect(x, 0, 1.5, H * 0.06); g.fillRect(x, H * 0.94, 1.5, H * 0.06); }
  if (d.cat === 'crisps') { ell(g, '#ffd400', fw / 2, H * 0.3, fw * 0.4, H * 0.13, -0.15); T(g, d.brand, fw / 2, H * 0.3, fw * 0.64, H * 0.11, '#c8102e', { rot: -0.15, where: d.key + ' brand' });
    TW(g, d.name, fw * 0.06, H * 0.725, fw * 0.88, H * 0.12, H * 0.07, fg, { lines: 2, al: 'center', floor: NAME_PX, where: d.key + ' name' }); }      // (two lines of it end clear of the size under it)
  else { T(g, d.brand, fw / 2, H * 0.13, fw * 0.84, H * 0.08, fg, { where: d.key + ' brand' }); TW(g, d.name, fw * 0.06, H * 0.19, fw * 0.88, H * 0.17, H * 0.08, fg, { lines: 2, al: 'center', floor: NAME_PX, where: d.key + ' name' }); }
  if (d.window) { fillRR(g, 'rgba(255,255,255,0.75)', fw * 0.14, H * 0.38, fw * 0.72, H * 0.4, 8); }
  if (d.pic && PICS[d.pic]) PICS[d.pic](g, 0, d.cat === 'crisps' ? H * 0.05 : H * 0.05, fw, H * 0.85, d);
  if (d.size) T(g, d.size, fw / 2, H * 0.875, fw * 0.6, H * 0.055, fg, { w: 700, f: NARROW, where: d.key + ' size' });
  if (d.joke) flash(g, d.joke, fw * 0.8, H * 0.6, Math.min(fw, H) * 0.17);
  crinkle(g, 0, H * 0.08, fw, H * 0.84, 8);
  g.fillStyle = shade(d.bg, -0.15); g.fillRect(fw, 0, W - fw, H); if (W - fw > 10) nutrition(g, fw + (W - fw) * 0.12, H * 0.3, (W - fw) * 0.76, H * 0.5);
};
P.bar = (g, d, W, H, fw) => {
  const fg = d.fg || ink(d.bg);
  g.fillStyle = d.bg; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = 0; x < fw; x += 3) { g.fillRect(x, 0, 1.4, H * 0.07); g.fillRect(x, H * 0.93, 1.4, H * 0.07); }
  T(g, d.brand, fw / 2, H * 0.17, fw * 0.86, H * 0.08, fg, { w: 700, f: SERIF, where: d.key + ' brand' });
  TW(g, d.name, fw * 0.06, H * 0.24, fw * 0.88, H * 0.16, H * 0.085, fg, { lines: 2, al: 'center', floor: NAME_PX, where: d.key + ' name' });
  // a broken-off square of chocolate, the pieces behind
  const cc = d.key.endsWith('white') ? '#f0e4c8' : d.key.endsWith('dark') ? '#2a1408' : '#5d3a1a';
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { fillRR(g, cc, fw * (0.16 + i * 0.24), H * (0.48 + j * 0.15), fw * 0.21, H * 0.13, 3); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(fw * (0.17 + i * 0.24), H * (0.485 + j * 0.15), fw * 0.18, 1.2); }
  if (d.joke) flash(g, d.joke, fw * 0.78, H * 0.82, Math.min(fw, H) * 0.15);
  else T(g, d.size, fw / 2, H * 0.86, fw * 0.6, H * 0.06, fg, { w: 700, f: NARROW, where: d.key + ' size' });
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, H * 0.08, fw, 1.5);
  g.fillStyle = shade(d.bg, -0.2); g.fillRect(fw, 0, W - fw, H);
};
P.pillow = (g, d, W, H, fw) => {      // frozen bags (their picture faces up when they lie in the freezer), packs of rolls
  if (d.rolls) {      // rolls in clear film: the rolls inside, the brand's band round the middle
    g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, W, H);
    const [nx] = d.rolls; for (let i = 0; i < nx; i++) { const x0 = i * fw / nx; const gr = g.createLinearGradient(x0, 0, x0 + fw / nx, 0); gr.addColorStop(0, '#d8d8d4'); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(1, '#d0d0cc'); g.fillStyle = gr; g.fillRect(x0 + 1, 0, fw / nx - 2, H); }
    g.fillStyle = d.bg; g.fillRect(0, H * 0.3, fw, H * 0.4); T(g, d.brand, fw / 2, H * 0.4, fw * 0.8, H * 0.16, '#fff', { where: d.key + ' brand' });
    TW(g, d.name, fw * 0.05, H * 0.5, fw * 0.9, H * 0.18, H * 0.11, '#fff', { lines: 1, al: 'center', floor: NAME_PX, where: d.key + ' name' });
    crinkle(g, 0, 0, fw, H, 10); g.fillStyle = '#e8e8e4'; g.fillRect(fw, 0, W - fw, H); g.fillStyle = d.bg; g.fillRect(fw, H * 0.3, W - fw, H * 0.4); return;
  }
  const fg = d.fg || ink(d.bg);
  g.fillStyle = d.bg; g.fillRect(0, 0, W, H);
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,255,255,0.3)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.15)'); g.fillStyle = gr; g.fillRect(0, 0, fw, H);
  g.fillStyle = 'rgba(0,0,0,0.2)'; for (let x = 0; x < fw; x += 3) { g.fillRect(x, 0, 1.4, H * 0.04); g.fillRect(x, H * 0.96, 1.4, H * 0.04); }
  frontTop(g, d, fw, H, { band: false });
  fillRR(g, 'rgba(255,255,255,0.8)', fw * 0.1, H * 0.36, fw * 0.8, H * 0.44, 10);
  if (d.pic && PICS[d.pic]) PICS[d.pic](g, fw * 0.05, H * 0.2, fw * 0.9, H * 0.7, d);
  // the snowflake and FROZEN
  g.strokeStyle = '#1e88e5'; g.lineWidth = 1.5; const sx = fw * 0.84, sy = H * 0.9, sr = Math.min(fw, H) * 0.05; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(sx + Math.cos(i * 1.047) * sr, sy + Math.sin(i * 1.047) * sr); g.lineTo(sx - Math.cos(i * 1.047) * sr, sy - Math.sin(i * 1.047) * sr); g.stroke(); }
  T(g, d.size || 'FROZEN', fw * 0.36, H * 0.9, fw * 0.5, H * 0.06, fg, { w: 700, f: NARROW, where: d.key + ' size' });
  crinkle(g, 0, H * 0.05, fw, H * 0.9, 9);
  g.fillStyle = shade(d.bg, -0.15); g.fillRect(fw, 0, W - fw, H);
};
P.tray = (g, d, W, H, fw) => {      // the film over the meat (or the cheese's wrapper), its label; the black tray on the side patch
  if (d.cat === 'yog') {      // a block of cheese in its wrapper
    g.fillStyle = d.fruit; g.fillRect(0, 0, fw, H); g.fillStyle = d.bg; g.fillRect(0, H * 0.6, fw, H * 0.4); g.fillRect(0, 0, fw, H * 0.08);
    T(g, d.brand, fw / 2, H * 0.72, fw * 0.8, H * 0.12, '#fff', { where: d.key + ' brand' }); T(g, d.name, fw / 2, H * 0.86, fw * 0.86, H * 0.12, '#ffd400', { where: d.key + ' name' });
    g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(0, H * 0.1, fw, 2); g.fillStyle = shade(d.bg, -0.2); g.fillRect(fw, 0, W - fw, H); return;
  }
  const M = { mince: ['#a8283a', '#c8484a'], chicken: ['#f0c8b0', '#e8b8a0'], sausage: ['#c8785a', '#b8684a'], bacon: ['#d86a6a', '#f4e0d0'], steak: ['#8a1a22', '#f0d0c0'], thighs: ['#e8b090', '#d89878'], burger: ['#9a3a32', '#b8584a'], ham: ['#f0a8a8', '#f8c8c0'] }[d.meat] || ['#a8283a', '#c8484a'];
  g.fillStyle = '#1a1a1a'; g.fillRect(0, 0, W, H); g.fillStyle = M[0]; g.fillRect(fw * 0.04, H * 0.06, fw * 0.92, H * 0.88);
  if (d.meat === 'mince') for (let i = 0; i < 160; i++) disc(g, i % 2 ? M[1] : shade(M[0], -0.2), fw * (0.05 + rnd() * 0.9), H * (0.07 + rnd() * 0.86), 1.2);
  else if (d.meat === 'sausage' || d.meat === 'burger') for (let i = 0; i < (d.meat === 'burger' ? 4 : 8); i++) { if (d.meat === 'burger') disc(g, M[1], fw * (0.27 + (i % 2) * 0.46), H * (0.3 + Math.floor(i / 2) * 0.42), H * 0.19); else fillRR(g, M[1], fw * 0.08, H * (0.09 + i * 0.105), fw * 0.84, H * 0.09, 6); }
  else if (d.meat === 'bacon' || d.meat === 'ham') for (let i = 0; i < 6; i++) { fillRR(g, i % 2 ? M[0] : M[1], fw * (0.06 + i * 0.03), H * (0.1 + i * 0.12), fw * 0.8, H * 0.14, 6); g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(fw * (0.06 + i * 0.03), H * (0.2 + i * 0.12), fw * 0.8, 2); }
  else for (let i = 0; i < 3; i++) ell(g, M[1], fw * (0.25 + i * 0.25), H * 0.5, fw * 0.11, H * 0.36, 0.2 * i);
  g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(fw * 0.08, H * 0.1, fw * 0.35, 2);      // (the film's shine)
  // the label: white, the brand in its blue band, the name, weight and price, the use-by
  fillRR(g, '#ffffff', fw * 0.42, H * 0.5, fw * 0.54, H * 0.44, 3); g.fillStyle = '#7a1a1a'; g.fillRect(fw * 0.42, H * 0.5, fw * 0.54, H * 0.12);
  T(g, d.brand, fw * 0.69, H * 0.56, fw * 0.5, H * 0.08, '#fff', { where: d.key + ' brand' });
  TW(g, d.name, fw * 0.44, H * 0.63, fw * 0.5, H * 0.2, H * 0.07, '#222', { lines: 2, al: 'center', floor: NAME_PX, where: d.key + ' name' });
  T(g, money(d.price), fw * 0.69, H * 0.88, fw * 0.5, H * 0.09, '#222', { where: d.key + ' price' });
  g.fillStyle = '#2a2a2a'; g.fillRect(fw, 0, W - fw, H);
};
P.loaf = (g, d, W, H, fw) => {      // the side of the loaf through its bag, the bag's print
  g.fillStyle = '#e8d2a0'; g.fillRect(0, 0, W, H); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, d.crust); gr.addColorStop(0.35, shade(d.crust, 0.35)); gr.addColorStop(1, shade(d.crust, 0.1)); g.fillStyle = gr; g.fillRect(0, 0, fw, H);
  if (d.seeds) for (let i = 0; i < 60; i++) ell(g, i % 2 ? '#3a2a1a' : '#e8d8b0', rnd() * fw, rnd() * H * 0.4, 1.5, 0.8, rnd() * 3);
  g.fillStyle = d.bg; g.fillRect(fw * 0.2, H * 0.3, fw * 0.6, H * 0.5); T(g, d.brand, fw / 2, H * 0.42, fw * 0.54, H * 0.14, '#fff', { where: d.key + ' brand' });
  TW(g, d.name, fw * 0.22, H * 0.52, fw * 0.56, H * 0.2, H * 0.13, '#ffd400', { lines: 1, al: 'center', floor: NAME_PX, where: d.key + ' name' });
  crinkle(g, 0, 0, fw, H, 8); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, 0, fw, H * 0.08);
  g.fillStyle = shade(d.crust, 0.3); g.fillRect(fw, 0, W - fw, H); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(fw, H * 0.4, W - fw, 2);
};
// round: v up the pack is canvas y = H * (1 - v); the front of the pack is the middle of the patch
const vy = (H, v) => H * (1 - v);
function labelFront(g, d, W, H, v0, v1, { bg, fg }) {      // the front half of a wrap-round label: brand, name, picture; the back: barcode
  const y0 = vy(H, v1), y1 = vy(H, v0), lh = y1 - y0, cx = W / 2, fwid = W * 0.44;
  g.fillStyle = bg; g.fillRect(0, y0, W, lh);
  T(g, d.brand, cx, y0 + lh * 0.16, fwid, lh * 0.15, fg, { where: d.key + ' brand' });
  if (d.pic && PICS[d.pic]) PICS[d.pic](g, cx - fwid / 2, y0 + lh * 0.18, fwid, lh * 0.62, d);
  TW(g, d.name, cx - fwid / 2, y0 + lh * 0.67, fwid, lh * 0.3, lh * 0.12, fg, { lines: 2, al: 'center', floor: NAME_PX, where: d.key + ' name' });
  if (lh > 14) { barcode(g, W * 0.03, y0 + lh * 0.3, W * 0.1, lh * 0.3); lines(g, W * 0.86, y0 + lh * 0.2, W * 0.1, Math.min(8, lh * 0.6 / 2.6 | 0)); }
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(W * 0.2, y0, 1, lh); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(0, y0, W, 1); g.fillRect(0, y1 - 1, W, 1);
}
function metal(g, W, y0, y1, tone = '#c8ccd0') { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, shade(tone, 0.3)); gr.addColorStop(0.5, tone); gr.addColorStop(1, shade(tone, -0.25)); g.fillStyle = gr; g.fillRect(0, y0, W, y1 - y0); }
P.tin = (g, d, W, H) => {
  metal(g, W, 0, H); labelFront(g, d, W, H, 0.07, 0.93, { bg: d.bg, fg: d.fg || ink(d.bg) });
  for (const v of [0.3, 0.5, 0.7]) { const y = vy(H, v); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, y - 1, W, 1); g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(0, y, W, 1); }      // (the ribs under the label)
};
P.can = (g, d, W, H) => {
  metal(g, W, 0, H, '#d0d4d8'); const y0 = vy(H, 0.9), y1 = vy(H, 0.05);
  g.fillStyle = d.bg; g.fillRect(0, y0, W, y1 - y0);
  const fg = d.fg || ink(d.bg), cx = W / 2;
  disc(g, shade(d.bg, 0.25), cx, (y0 + y1) / 2, (y1 - y0) * 0.28); T(g, d.brand, cx, (y0 + y1) * 0.5, W * 0.4, (y1 - y0) * 0.16, fg, { where: d.key + ' brand' });
  TW(g, d.name.replace(d.brand + ' ', ''), cx - W * 0.21, y0 + (y1 - y0) * 0.68, W * 0.42, (y1 - y0) * 0.2, (y1 - y0) * 0.1, fg, { lines: 1, al: 'center', floor: NAME_PX, where: d.key + ' name' });
  for (let i = 0; i < 6; i++) disc(g, 'rgba(255,255,255,0.35)', cx - W * 0.15 + rnd() * W * 0.3, y0 + (y1 - y0) * (0.1 + rnd() * 0.15), 1.4);
  T(g, d.size, W * 0.9, y1 - (y1 - y0) * 0.08, W * 0.14, (y1 - y0) * 0.06, fg, { w: 700, f: NARROW, where: d.key + ' size' });
  if (y1 - y0 > 20) barcode(g, W * 0.02, y0 + (y1 - y0) * 0.55, W * 0.08, (y1 - y0) * 0.22);
};
P.jar = (g, d, W, H) => {
  g.fillStyle = d.glass; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(W * 0.38, 0, W * 0.04, H); g.fillRect(W * 0.62, 0, W * 0.02, H);
  metal(g, W, 0, vy(H, 0.84), d.lid || '#c8c8c8'); g.fillStyle = 'rgba(0,0,0,0.18)'; for (let x = 0; x < W; x += 3) g.fillRect(x, vy(H, 0.98), 1, vy(H, 0.86) - vy(H, 0.98));      // (the lid's grip)
  labelFront(g, d, W, H, 0.14, 0.72, { bg: d.label, fg: d.fg || d.acc });
};
P.pot = (g, d, W, H) => {
  g.fillStyle = d.bg; g.fillRect(0, 0, W, H); metal(g, W, 0, vy(H, 0.95), '#d8dce0');
  const cx = W / 2, fg = d.fg || '#1e4ea8';
  disc(g, d.fruit, cx, vy(H, 0.5), H * 0.16); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(cx - H * 0.05, vy(H, 0.56), H * 0.04, 0, 7); g.fill();
  T(g, d.brand, cx, vy(H, 0.82), W * 0.42, H * 0.12, fg, { where: d.key + ' brand' });
  TW(g, d.name, cx - W * 0.22, vy(H, 0.31), W * 0.44, H * 0.27, H * 0.12, fg, { lines: 2, al: 'center', floor: NAME_PX, where: d.key + ' name' });
};
P.tube = (g, d, W, H) => {      // (it lies along the shelf: v runs along it)
  g.fillStyle = d.bg; g.fillRect(0, 0, W, H); const fg = d.fg || ink(d.bg), cx = W / 2;
  for (const [a, b] of [[0, 0.08], [0.92, 1]]) { g.fillStyle = shade(d.bg, -0.2); g.fillRect(0, vy(H, b), W, (b - a) * H); g.fillStyle = 'rgba(255,255,255,0.25)'; for (let x = 0; x < W; x += 4) g.fillRect(x, vy(H, b), 1.5, (b - a) * H); }
  for (let i = 0; i < 4; i++) disc(g, d.bis, cx - W * 0.06 + (i % 2) * W * 0.12, vy(H, 0.2 + i * 0.18), Math.min(W * 0.07, H * 0.08));
  T(g, d.brand, cx - W * 0.17, H / 2, H * 0.6, W * 0.1, fg, { rot: -Math.PI / 2, where: d.key + ' brand' });
  T(g, d.name, cx + W * 0.17, H / 2, H * 0.72, W * 0.07, fg, { rot: -Math.PI / 2, where: d.key + ' name' });
  crinkle(g, 0, 0, W, H, 6);
};
P.bottle = (g, d, W, H) => {
  g.fillStyle = d.liquid; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(W * 0.36, 0, W * 0.05, H); g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(W * 0.6, 0, W * 0.02, H);
  g.fillStyle = 'rgba(220,235,240,0.6)'; g.fillRect(0, 0, W, vy(H, 0.84));      // (the empty neck: clear plastic)
  g.fillStyle = d.cap; g.fillRect(0, 0, W, vy(H, 0.915)); g.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = 0; x < W; x += 3) g.fillRect(x, 0, 1, vy(H, 0.915));
  const [l0, l1] = d.lab || [0.3, 0.62]; labelFront(g, d, W, H, l0, l1, { bg: d.label, fg: d.fg || ink(d.label) });
};
P.wine = (g, d, W, H) => {
  g.fillStyle = d.glass; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(W * 0.37, 0, W * 0.04, H);
  g.fillStyle = d.cap; g.fillRect(0, 0, W, vy(H, 0.79)); g.fillStyle = 'rgba(255,255,255,0.2)'; g.fillRect(0, vy(H, 0.81), W, 1.5);
  const y0 = vy(H, 0.52), y1 = vy(H, 0.14), lh = y1 - y0, cx = W / 2, fg = d.fg || d.acc;
  g.fillStyle = d.label; g.fillRect(W * 0.18, y0, W * 0.64, lh); g.strokeStyle = d.acc; g.lineWidth = 1; g.strokeRect(W * 0.2, y0 + 2, W * 0.6, lh - 4);
  T(g, d.brand, cx, y0 + lh * 0.14, W * 0.42, lh * 0.08, fg, { w: 700, f: SERIF, where: d.key + ' brand' });
  TW(g, d.name, cx - W * 0.21, y0 + lh * 0.22, W * 0.42, lh * 0.3, lh * 0.15, fg, { lines: 2, al: 'center', f: SERIF, w: 700, floor: NAME_PX, where: d.key + ' name' });
  if (d.joke) T(g, d.joke, cx, y0 + lh * 0.62, W * 0.42, lh * 0.07, fg, { w: 400, f: SERIF, where: d.key + ' joke' });
  disc(g, d.acc, cx, y0 + lh * 0.78, lh * 0.08); T(g, '2024', cx, y0 + lh * 0.92, W * 0.2, lh * 0.07, fg, { w: 700, f: SERIF, where: d.key + ' year' });
  if (d.fizz) { g.fillStyle = d.cap; g.fillRect(0, vy(H, 0.84), W, vy(H, 0.79) - vy(H, 0.84)); }
};
P.milk = (g, d, W, H) => {
  const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#e8e8e2'); gr.addColorStop(0.4, '#fbfbf8'); gr.addColorStop(1, '#e4e4de'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(200,205,200,0.7)'; g.fillRect(0, 0, W, vy(H, 0.86)); g.fillStyle = d.cap; g.fillRect(0, 0, W, vy(H, 0.9));
  const y0 = vy(H, 0.6), y1 = vy(H, 0.24), lh = y1 - y0, cx = W / 2;
  g.fillStyle = '#ffffff'; g.fillRect(W * 0.25, y0, W * 0.5, lh); g.fillStyle = d.stripe; g.fillRect(W * 0.25, y0, W * 0.5, lh * 0.3); g.fillRect(W * 0.25, y1 - lh * 0.1, W * 0.5, lh * 0.1);
  T(g, d.brand, cx, y0 + lh * 0.15, W * 0.44, lh * 0.2, '#fff', { where: d.key + ' brand' });
  TW(g, d.name.replace(' 4 PINTS', ''), cx - W * 0.22, y0 + lh * 0.32, W * 0.44, lh * 0.3, lh * 0.16, d.stripe, { lines: 2, al: 'center', floor: NAME_PX, where: d.key + ' name' });
  T(g, '4 PINTS', cx, y0 + lh * 0.75, W * 0.3, lh * 0.13, '#222', { where: d.key + ' size' });
};
P.toil = (g, d, W, H) => {
  const fg = d.fg || ink(d.bg); g.fillStyle = d.bg; g.fillRect(0, 0, W, H);
  const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0.3, 'rgba(255,255,255,0)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.35)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = d.cap; g.fillRect(0, 0, W, vy(H, 0.86));
  const cx = W / 2; T(g, d.brand, cx, vy(H, 0.72), W * 0.42, H * 0.08, fg, { where: d.key + ' brand' });
  TW(g, d.name, cx - W * 0.21, vy(H, 0.64), W * 0.42, H * 0.2, H * 0.07, fg, { lines: 2, al: 'center', floor: NAME_PX, where: d.key + ' name' });
  for (let i = 0; i < 5; i++) disc(g, 'rgba(255,255,255,0.5)', cx - W * 0.1 + rnd() * W * 0.2, vy(H, 0.25 + rnd() * 0.15), 2 + rnd() * 3);
  T(g, d.size, cx, vy(H, 0.1), W * 0.3, H * 0.05, fg, { w: 700, f: NARROW, where: d.key + ' size' });
  if (H > 60) barcode(g, W * 0.04, vy(H, 0.5), W * 0.1, H * 0.12);
};
// a can-family design that isn't a can (body spray): painted as a can
const paintOf = (d) => d.cat === 'toil' && d.fam === 'can' ? (g, dd, W, H) => P.toil(g, dd, W, H) : P[d.fam];

// the shelf-edge ticket: an electronic shelf label (e-paper in a grey housing): the name, the price, the price per
// kilo / litre; a promotion's price in a yellow LIDL PLUS box, or a red multibuy band
export const TICKET = [0.075, 0.033];      // its size on the shelf edge (m)
function paintTicket(g, d, W, H) {
  fillRR(g, '#c9ccd0', 0, 0, W, H, 4); fillRR(g, '#eceae0', 3, 3, W - 6, H - 6, 2);
  const pr = d.lines || priceLines(d), promo = pr.promo;
  TW(g, d.tname || d.name, 5, 4, W * (promo ? 0.5 : 0.56), H * 0.42, H * 0.18, '#111', { lines: 2, w: 700, f: NARROW, min: 4, where: d.key + ' ticket name' });
  if (pr.kind === 'plus') { fillRR(g, '#ffe600', W * 0.55, 4, W * 0.42, H - 8, 2); T(g, 'PLUS', W * 0.76, H * 0.26, W * 0.38, H * 0.16, '#1e4ea8', { where: d.key + ' ticket plus' }); T(g, promo, W * 0.76, H * 0.62, W * 0.38, H * 0.38, '#111', { where: d.key + ' ticket promo' }); T(g, 'WAS ' + pr.main, W * 0.27, H * 0.62, W * 0.46, H * 0.2, '#333', { w: 700, f: NARROW, where: d.key + ' ticket was' }); }
  else if (pr.kind === 'multi') { fillRR(g, '#d81b1b', W * 0.52, 4, W * 0.45, H * 0.42, 2); T(g, promo, W * 0.745, H * 0.28, W * 0.41, H * 0.26, '#fff', { where: d.key + ' ticket multi' }); T(g, pr.main, W * 0.745, H * 0.72, W * 0.41, H * 0.34, '#111', { where: d.key + ' ticket price' }); }
  else T(g, pr.main, W * 0.79, H * 0.56, W * 0.38, H * 0.46, '#111', { where: d.key + ' ticket price' });
  const up = d.unit !== undefined ? d.unit : unitPrice(d); if (up && pr.kind !== 'plus') T(g, up, W * 0.27, H * 0.78, W * 0.46, H * 0.16, '#444', { w: 700, f: NARROW, min: 4, where: d.key + ' ticket unit' });
  g.fillStyle = '#9aa0a6'; g.fillRect(W - 9, H - 8, 4, 3);      // (the label's little status light)
}
// the cardboard trays the stock comes in (cut open, left on the shelf): six looks
export const TRAYS = [['#b8915c', null], ['#b8915c', '#2a2a2a'], ['#f2f0ea', '#1e4ea8'], ['#c8102e', '#ffffff'], ['#2e7d32', '#ffffff'], ['#ffd400', '#1e4ea8']];
function paintTray(g, [bg, print], W, H, fw) {      // (a lip shows one column of it, drawn out along it: stock.js srpTray; so bands across it only)
  g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 6; i++) g.fillRect(0, H * (0.15 + i * 0.14), W, 0.8);      // (the corrugation showing)
  if (print) { g.fillStyle = print; g.fillRect(0, H * 0.55, fw, H * 0.22); }
  else { g.fillStyle = 'rgba(40,30,20,0.45)'; g.fillRect(0, H * 0.45, fw, 1.5); }      // (a plain one's tear-off line)
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, fw, 1.5);      // (the cut edge)
  g.fillStyle = shade(bg, -0.12); g.fillRect(fw, 0, W - fw, H);
}

// ---------------------------------------------------------------- the atlas
const DENS = 720;      // pixels a metre on a pack's front
// (small packs get more: a jar's or a yogurt's name is a centimetre high, and they're what you look at closest)
const FAM_DENS = { jar: 1.7, pot: 1.6, tin: 1.35, can: 1.5, tray: 1.4, bar: 1.25, toil: 1.35, tube: 1.25 };
const align = (n, a = 16) => Math.ceil(n / a) * a, PAD = 8;
// the patch sizes: [W, H, fw (box class: the front's width)]
function patchSize(d) {
  const [w, h, dd] = d.dims, cls = FAMS[d.fam], D = DENS * (FAM_DENS[d.fam] || 1);
  if (cls === 'round') return [Math.max(64, Math.min(320, Math.round(Math.PI * Math.max(w, dd) * D * 0.85))), Math.max(48, Math.min(320, Math.round(h * D))), 0];
  const up = FAM_UP[d.fam], fwid = Math.max(24, Math.min(288, Math.round(w * D))), fh = Math.max(24, Math.min(288, Math.round((up ? dd : h) * D)));
  return [Math.round(fwid / FRONT), fh, fwid];      // (every box-class patch: its front the same share of it, as the shapes are wrapped)
}
export const FAM_UP = { tray: true };      // (shapes built with their picture on top)
let ATLAS = null;
// paint every design (and its ticket, and the trays) onto one canvas; returns { tex, cell(key), ticket(key), tray(i) }
export function productAtlas() { if (ATLAS) return ATLAS; const w = painting(); while (!w.next().done); return ATLAS; }      // (kept: shared(), till forgetAtlas)
// (the same, ahead of the shop being made and a few designs at a time, the page free in between: it's 400 ms in one go. RACE A MATE asks for it)
export async function atlasAhead(late, breath) { if (ATLAS) return; const w = painting(); while (!w.next().done) if (late()) await breath(); }      // (kept: only asks if it's been painted, hands out nothing)
function* painting() {
  _s = 4242;
  const items = [];
  for (const d of DESIGNS) { if (d.nrg !== undefined) continue; const [W, H, fw] = patchSize(d); items.push({ id: d.key, W, H, fw, paint: (g) => paintOf(d)(g, d, W, H, fw) }); }
  // (a ticket is a thin box: its face the front 3/4 of its patch, its grey housing the rest)
  const tk = (d) => ({ id: 'ticket:' + d.key, W: 140, H: 46, fw: 105, paint: (g) => { fillRR(g, '#b8bcc0', 0, 0, 140, 46, 0); paintTicket(g, d, 105, 46); } });
  for (const d of DESIGNS) items.push(tk(d));
  for (const [k, [name, price, unit]] of Object.entries(PRODUCE)) items.push(tk({ key: 'produce:' + k, name, tname: name, price, unit: unit === 'each' ? 'EACH' : unit, size: '' }));
  TRAYS.forEach((t, i) => items.push({ id: 'tray:' + i, W: 128, H: 48, fw: 96, paint: (g) => paintTray(g, t, 128, 48, 96) }));
  // pack them in rows, tallest first, on a 16-pixel grid with a margin each
  items.sort((a, b) => b.H - a.H || b.W - a.W);
  const PW = 2048; let x = 0, y = 0, rowH = 0;
  for (const it of items) { const cw = align(it.W + PAD * 2), ch = align(it.H + PAD * 2); if (x + cw > PW) { x = 0; y += rowH; rowH = 0; } it.x = x + PAD; it.y = y + PAD; x += cw; rowH = Math.max(rowH, ch); }
  const PH = align(y + rowH, 64);
  const cv = document.createElement('canvas'); cv.width = PW; cv.height = PH; cv.__once = true; const G = cv.getContext('2d');
  const tmp = document.createElement('canvas'), tg = tmp.getContext('2d');
  const cells = new Map();
  for (const it of items) {
    tmp.width = it.W; tmp.height = it.H; tg.clearRect(0, 0, it.W, it.H); tg.save(); it.paint(tg); tg.restore();
    G.drawImage(tmp, it.x - PAD, it.y - PAD, it.W + PAD * 2, it.H + PAD * 2);      // (stretched underneath: its own edge colours run on into the margin)
    G.drawImage(tmp, it.x, it.y);
    cells.set(it.id, [it.x / PW, 1 - (it.y + it.H) / PH, it.W / PW, it.H / PH]); { const mine = _s; yield; _s = mine; }      // (whoever else throws these dice meanwhile: the same pictures come out)
  }
  tmp.width = tmp.height = 1;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.flipY = true;
  tex.name = 'products'; shared(tex);      // (one for every game in the shop: memory.js leaves it be until forgetAtlas)
  ATLAS = { tex, cells, size: [PW, PH], cell: (k) => cells.get(k), ticket: (k) => cells.get('ticket:' + k), tray: (i) => cells.get('tray:' + i) };
  return ATLAS;
}
export function forgetAtlas() { const t = ATLAS && ATLAS.tex; ATLAS = null; return t; }      // (somewhere with no shelves next: 43MB on the graphics chip for nothing. The next shop draws its own: stock.js forgetProducts)
