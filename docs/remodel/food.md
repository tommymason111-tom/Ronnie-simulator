# Food remodel checklist (owner, 2026-12-04: "all foods checked and remodelled to be more detailed")

Owner rules: every food raised to the most detailed (no difference in detail between foods); rate each 1-5 (5 = the
2.31.138 burger / 2.31.131 taco and chips); finish with one consistency sheet, all foods side by side at the same scale and
lighting, and fix any that look plainer. Keep each food's size, centre, grip (`js/hold.js`) and bite stages. Must stay
clean: `tests/seethrough`, `tests/bites`, `tests/bitehitch`. Close-up = `js/foodmodels.js` / `js/foodveg.js`; far =
`js/foods.js` (`meshFor`, also the food guns' burger/kebab via `itemParts`); the home-screen tray uses the same `Item`s.
Sheets: `scratchpad/food/remodel/` (`allsheet.mjs` + `allpage.py`).

Rating = close / far, before -> after. Far shapes: all made from the close-ups now (foods.js `farSteps`), so they rate one below their close-up at most (simplified, ~25px on screen). Status: todo / done (version).

| food | rating close | rating far | close-up | far | notes |
|---|---|---|---|---|---|
| burger | 5 | 2->4 | done (2.31.138) | done (far from close-up) | also food-gun projectile |
| pizza | 5 | 1->4 | done (2.31.138) | done (far from close-up) | |
| crisps | 5 | 1->4 | done (2.31.138) | done (far from close-up) | |
| choc | 5 | 1->4 | done (2.31.138) | done (far from close-up) | |
| taco | 5 | 1->4 | done (2.31.131) | done (far from close-up) | far is a block of colours |
| fries | 5 | 2->4 | done (2.31.131) | done (far from close-up) | |
| onionrings | 4->5 | 1->4 | done (2.31.155): cracked black pepper | done (far from close-up) | |
| churros | 4->5 | 1->4 | done (2.31.155): sugar crystals and cinnamon | done (far from close-up) | |
| doughnut | 3->5 | 2->4 | done (2.31.154): fried pores, icing bubbles | done (far from close-up) | |
| hotdog | 3->5 | 2->4 | done (2.31.154): grill marks along its length (capsule fix), onions and sauces on top of the sausage, flour and freckles on the roll | done (far from close-up) | |
| kebab | 3->5 | 1->4 | done (2.31.154): grease on the paper, chilli flakes and parsley | done (far from close-up) | also food-gun projectile |
| chicken | 3->5 | 2->4 | done (2.31.143) | done (far from close-up) | |
| cookie | 2->5 | 2->4 | done (2.31.154): lighter glossy chunks, small chips, melted puddles, brown sugar, sugar crystals | done (far from close-up) | |
| icecream | 3->5 | 2->4 | done (2.31.155): drips down the cone, crushed nuts | done (far from close-up) | |
| sausageroll | 3->5 | 2->4 | done (2.31.143) | done (far from close-up) | |
| nuggets | 3->5 | 1->4 | done (2.31.143) | done (far from close-up) | |
| pasty | 3->5 | 1->4 | done (2.31.154): blisters, thicker egg wash, flour on the base, second slit, gravy run | done (far from close-up) | |
| burrito | 2->5 | 2->4 | done (2.31.154): toasted spots and crinkles now show (capsule had no middle rings), foil rim, marker scrawl, filling bits | done (far from close-up) | |
| waffle | 2->5 | 1->4 | done (2.31.143) | done (far from close-up) | |
| pancakes | 2->5 | 1->4 | done (2.31.143) | done (far from close-up) | |
| cupcake | 3->5 | 1->4 | done (2.31.143) | done (far from close-up) | |
| broccoli | 3->5 | 2->4 | done (2.31.144) | done (far from close-up) | fruit & veg in foodveg.js |
| carrot | 4->5 | 1->4 | done (2.31.157): root hairs, root pits, soil, more leaflets | done (far from close-up) | |
| celery | 3->5 | 1->4 | done (2.31.157): stringy fibres along the ribs, pale flecks, brown scars | done (far from close-up) | |
| sprout | 3->5 | 1->4 | done (2.31.157): yellowing and brown marks on the outer leaves | done (far from close-up) | |
| apple | 4->5 | 2->4 | done (2.31.151): stronger streaks, pale pores, dry calyx | done (far from close-up) | |
| pear | 4->5 | 2->4 | done (2.31.151): brown freckles, dry calyx | done (far from close-up) | |
| orange | 4->5 | 2->4 | done (2.31.152): oil pits, a leaf on the stalk | done (far from close-up) | |
| banana | 3->5 | 2->4 | done (2.31.151): five ridges, streaks, bruise, sugar spots with halos, sticker, tip nub, collar and fibrous stalk end | done (far from close-up) | |
| tomato | 4->5 | 2->4 | done (2.31.151): six curled sepals, knuckled stalk, pale shoulder star, gold flecks | done (far from close-up) | |
| cucumber | 3->5 | 2->4 | done (2.31.157): pale ground patch, waxy bloom | done (far from close-up) | |
| pepper | 4->5 | 2->4 | done (2.31.152): calyx points, ridged stalk | done (far from close-up) | |
| cauliflower | 4->5 | 2->4 | done (2.31.157): knobbly curd, brown spots, leaf midribs | done (far from close-up) | |
| croissant | 4->5 | 2->4 | done (2.31.151): the layers as real grooves, uneven egg wash | done (far from close-up) | Lidl bakery |
| baguette | 4->5 | 3->4 | done (2.31.157): dark crust blisters, flour | done (far from close-up) | |
| muffin | 3->5 | 2->4 | done (2.31.155): the dome's cracks | done (far from close-up) | |
| painchoc | 3->5 | 2->4 | done (2.31.151): the side and end layers as real ridges, egg wash, chocolate drip | done (far from close-up) | |
| swirl | 3->5 | 2->4 | done (2.31.155): raisins in the grooves | done (far from close-up) | |
| icedbun | 3->5 | 3->4 | done (2.31.144, 2.31.152): coconut scatter | done (far from close-up) | |
| pretzel | 3->5 | 2->4 | done (2.31.155): more salt, dark lye blisters | done (far from close-up) | |
| scotch egg (launcher projectile) | 4 | - | checked: knobbly breadcrumb, toasted patches, big crumbs (in flight only) | - | sndkit.js projGeo |
| leftovers: wrapper, crust, bone, chipbox | - | 2->4 | - | done (2.31.151): creased greasy wrapper, blistered crust, knobbly bone, printed greasy chip box with a chip, crumbs, ketchup | props, one shape |

Final consistency sheet (2.31.157, all foods side by side, same scale and lighting): `scratchpad/food/remodel/consistency_all5.png`. Every food is rated 5. Only the scotch egg projectile (a gun round, `js/sndkit.js` `projGeo`) is still a 4.
