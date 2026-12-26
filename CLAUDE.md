# Working on Monsoon

Read `VISION.md` (one page) for what the game is and the five rules every change has to fit.

## Commands

- `npm run dev` — start Vite dev server on http://127.0.0.1:5178
- `npm test` — fast unit test suite (`node --test tests/*.test.js`)
- `npm run build` — production build (`dist/`)
- `npm run portable` — single-file offline build (`release/Monsoon.html`)
- `npm run test:campaign` — Playwright desktop & phone pass (saves to `playtests/`)
- `npx prettier --no-semi --single-quote --print-width 110` — code formatting

## Guidelines

- **Integrate, don't fragment:** Keep trade, inventory, NPCs, captains, combat, and exploration connected through shared systems instead of inventing disconnected mini-games or side panels.
- **Existing code is not proof that Ben wants something.** Some of it is left over from the first version. Before extending a mechanic, prop or perk, check it against the rules in `VISION.md`. If it breaks one, say so and propose cutting it. Do not extend it, rename it or give it a new skill.
- **When you ban something in a document, remove it from the code in the same change,** with its text, tests and comments.
- **Keep both UIs working:** **Astrolabe** and **Helm** share the same game logic and screens.
- **Visual/3D changes:** Use shared materials in `src/mesh.js` (`surface`, `garment`, `lathe`) and verify changes visually in a browser or Playwright screenshot.
- **Do not run `tests/live-trade.mjs` unasked** (it makes paid API calls).
- **Keep documentation minimal.** Do not add sprawling design ledgers, triage logs, or test pins that police prose.
