# The Dingers car picker

The owner's page for marking cars (keep, change, get rid) and ideas, with a picture of each from every side. It's a private artifact ("Dingers car picker").

1. `OUT=/tmp/picker node tools/salad/picker/spin.mjs chloe+harry3`: new pictures of those cars (about 5 s each; three runs at once is fine).
2. `OUT=/tmp/picker node tools/salad/picker/cars.mjs done chloe harry3`: the list again, with those marked as changed; or with no `done` for a plain refresh.
3. Update the artifact with `publish_files`: `cars.js`, and the pictures that changed (`cars/<id>.webp`, `cars/<id>_s.webp`); `index.html` and `ideas.js` too if they did.

The marks are in its database, collection `cars`: `n<number>` with `mark` (keep, change, drop), `note`, `at`. Ideas are numbers 201 to 360 (`ideas.py` makes `ideas.js`): keep = make it, change = maybe, drop = no.
