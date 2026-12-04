# Food remodel checklist (owner, 2026-12-04: "all foods checked and remodelled to be more detailed")

Owner rules: every food raised to the most detailed (no difference in detail between foods); rate each 1-5 (5 = the
2.31.138 burger / 2.31.131 taco and chips); finish with one consistency sheet, all foods side by side at the same scale and
lighting, and fix any that look plainer. Keep each food's size, centre, grip (`js/hold.js`) and bite stages. Must stay
clean: `tests/seethrough`, `tests/bites`, `tests/bitehitch`. Close-up = `js/foodmodels.js` / `js/foodveg.js`; far =
`js/foods.js` (`meshFor`, also the food guns' burger/kebab via `itemParts`); the home-screen tray uses the same `Item`s.
Sheets: `scratchpad/food/remodel/` (`allsheet.mjs` + `allpage.py`).

Rating = close / far, before -> after. Status: todo / done (version).

| food | rating close | rating far | close-up | far | notes |
|---|---|---|---|---|---|
| burger | 5 | 2 | done (2.31.138) | todo | also food-gun projectile |
| pizza | 5 | 1 | done (2.31.138) | todo | |
| crisps | 5 | 1 | done (2.31.138) | todo | |
| choc | 5 | 1 | done (2.31.138) | todo | |
| taco | 5 | 1 | done (2.31.131) | todo | far is a block of colours |
| fries | 5 | 2 | done (2.31.131) | todo | |
| onionrings | 4 | 1 | done (2.31.138) | todo | |
| churros | 4 | 1 | done (2.31.138) | todo | |
| doughnut | 3->4 | 2 | done (2.31.143) | todo | |
| hotdog | 3->4 | 2 | done (2.31.143) | todo | |
| kebab | 3->4 | 1 | done (2.31.143) | todo | also food-gun projectile |
| chicken | 3->5 | 2 | done (2.31.143) | todo | |
| cookie | 2->4 | 2 | done (2.31.143) | todo | |
| icecream | 3->4 | 2 | done (2.31.143) | todo | |
| sausageroll | 3->5 | 2 | done (2.31.143) | todo | |
| nuggets | 3->5 | 1 | done (2.31.143) | todo | |
| pasty | 3->4 | 1 | done (2.31.143) | todo | |
| burrito | 2->4 | 2 | done (2.31.143) | todo | |
| waffle | 2->5 | 1 | done (2.31.143) | todo | |
| pancakes | 2->5 | 1 | done (2.31.143) | todo | |
| cupcake | 3->5 | 1 | done (2.31.143) | todo | |
| broccoli | 3->5 | 2 | done (2.31.144) | todo | fruit & veg in foodveg.js |
| carrot | 4 | 1 | todo | todo | |
| celery | 3->4 | 1 | done (2.31.144) | todo | |
| sprout | 3 | 1 | todo | todo | |
| apple | 4 | 2 | todo | todo | |
| pear | 4 | 2 | todo | todo | |
| orange | 4 | 2 | todo | todo | |
| banana | 3 | 2 | todo | todo | |
| tomato | 4 | 2 | todo | todo | |
| cucumber | 3->4 | 2 | done (2.31.144) | todo | |
| pepper | 4 | 2 | todo | todo | |
| cauliflower | 4 | 2 | todo | todo | |
| croissant | 4 | 2 | todo | todo | Lidl bakery |
| baguette | 4 | 3 | todo | todo | |
| muffin | 3->4 | 2 | done (2.31.144) | todo | |
| painchoc | 3 | 2 | todo (flakes tried and dropped in 2.31.144: looked like bacon bits) | todo | |
| swirl | 3->4 | 2 | done (2.31.144) | todo | |
| icedbun | 3->4 | 3 | done (2.31.144) | todo | |
| pretzel | 3->4 | 2 | done (2.31.144) | todo | |
| scotch egg (launcher projectile) | ? | - | check | - | sndkit.js |
| leftovers: wrapper, crust, bone, chipbox | - | ? | - | check | |
