# Working on Monsoon

Read `DESIGN.md` before changing anything. It says what the game is and the rules every change has to fit. `TRIAGE.md` records what was kept, merged and cut, and why.

## Before adding anything

- Check the change against the seven rules in `DESIGN.md`. If it needs a new system, screen type, reward or unnamed role, stop and ask Ben.
- New merchants, goods, offices and commissions are data in the shared model (`src/cast.js`, `src/deals.js`). Do not write a new module with its own state, screen and vocabulary.
- Prefer removing and merging to adding. If something is replaced, delete what it replaces in the same change.
- Player-facing text follows the Words table in `DESIGN.md`. Run `node tests/script.mjs` and read the text of the screens you touched.

## History

- Historical claims need a source that was actually read. Mark anything else unchecked in the data, and say in the game what is the game's own invention.
- Ben is a historian of this trade. Ask him when the record is unclear. Do not fill a gap with something that sounds period.

## Practical

- Format with `npx prettier --no-semi --single-quote --print-width 110`. The repo has no formatter config.
- `npm test` runs the rule tests in about 20 seconds. Run it before every commit.
- Browser tests are the `.mjs` files in `tests/`. They start their own server. Run the ones for the area you changed.
- `tests/live-trade.mjs` calls the paid dialogue service. Do not run it unasked.
- One session edits the game at a time. Commit finished work. Do not leave it uncommitted for another session to find.
- The dev server runs on port 5178.
