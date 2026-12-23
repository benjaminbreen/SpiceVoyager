# Working on Monsoon

Read `DESIGN.md` before changing anything. It says what the game is and the rules every change has to fit. `TRIAGE.md` records what was kept, merged and cut, and why.

## Before adding anything

- Check the change against the seven rules in `DESIGN.md`. If it needs a new system, screen type, reward or unnamed role, stop and ask Ben.
- New merchants, goods, offices and commissions are data in the shared model (`src/cast.js`, `src/neighbours.js`, `src/deals.js`). Do not write a new module with its own state, screen and vocabulary.
- A person's trade decides what they offer. A maker of one of the port's goods sells a lot at the door (`makes` in `src/neighbours.js`). A merchant, broker, druggist or jeweller deals in rare goods (`dealer` in `src/factors.js`). A pilot, boat builder or cook may sign on as crew (`berth` in `src/company.js`). Add a person as a row with a trade. Do not give anyone an offer their trade does not explain, and do not write a rule for one port.
- Prefer removing and merging to adding. If something is replaced, delete what it replaces in the same change.
- Player-facing text follows the Words table in `DESIGN.md`. Run `npm run script -- aceh --screen merchant` (any port, any screen) and read the text of the screens you touched.

## History

- Historical claims need a source that was actually read. Mark anything else unchecked in the data, and say in the game what is the game's own invention.
- Ben is a historian of this trade. Ask him when the record is unclear. Do not fill a gap with something that sounds period.

## Practical

- Format with `npx prettier --no-semi --single-quote --print-width 110`. The repo has no formatter config.
- `npm test` runs the rule tests in about 20 seconds. Run it before every commit. It includes the checks on screen text, on names and imports, on unused functions, and the pinned counts in `tests/guards.test.js`.
- `npm run test:campaign` plays one pass of the game in a real browser at desktop and phone size, and saves pictures in `playtests/`. Run it after changing a screen or anything the 3D scene draws, and look at the pictures.
- `npm run test:browser` runs every browser suite in turn, at desktop and phone size, and takes about 20 minutes. `npm run test:browser -- bar helm` runs the ones you name. Run the ones for the area you changed.
- A suite that tests something that was cut is deleted with it. Do not leave failing suites in `tests/`.
- The ports from Mozambique to Batavia draw their own scene in `src/portView.js`. Something added to the scene in `src/view.js` does not show there.
- Everything solid is drawn with the shared surfaces in `src/mesh.js`: `surface(name, colour)` for a thing built from parts, `m.face`, `m.box` and `kit(...)` in `src/portArt.js` and `src/landmarkArt.js` for a building. They give it relief, rounded and rubbed edges, and reflected sky. `bumpScale` there is the true depth of the relief in metres. Do not make a new material for one object.
- Draw round things with `lathe`, not stacked cylinders. Plain cloth is `canvas`. Clothes go through `garment`, which weaves it finer. A new weave goes in `woven` so that its edges do not rub pale.
- Phones get none of the edge, wear or relief shading, and fewer sides on round things. Extra detail goes behind `handheld`. After changing what a scene draws, run `node tests/harbours.mjs --phone` and `node tests/workshops.mjs --phone`, which hold the phone limits.
- Make a passer-by with `passer` in `src/citizen.js`. The camera then sees past them when they stand in front of it. Add anything they carry separately to `passing`.
- `?port=<slug>` in the address starts an unsaved game in that port, for checking. Add `&stall=0` to stand at the merchant's stall or `&visit=5` to stand at an inland house's door.
- The solid piece on the Examine page is `src/pieceStage.js`. It is given only `pieceLook(lot)` from `src/pieceArt.js`, which holds what the traveler has found out and nothing else. A new mark or a new kind of piece goes into `pieceLook` first, with a test in `tests/lots.test.js`. To see it, open `?port=aceh&stall=0`, speak to the merchant and choose Examine.
- Helm's Examine page is `assay` in `src/windrose.js`. Its words come from the rules, not the page: `verdict(lot)` and `bench(lot)` in `src/lots.js`, and `reckon` in `src/exchange.js` for the price. A new trial needs `tells` in the `trials` table, and `cost` if it alters the piece. Windrose keeps the older `specimen` page.
- `tests/live-trade.mjs` calls the paid dialogue service. Do not run it unasked.
- One session edits the game at a time. Commit finished work. Do not leave it uncommitted for another session to find.
- The dev server runs on port 5178.
