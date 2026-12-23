# Monsoon

A stylized, historically grounded 3D adventure and spice/drug trading game set across the early modern Indian Ocean. Sail between twelve ports and uncharted desert islands, explore hinterlands and underground caves, climb and sneak across rooftops, fight with Zelda-like staff combat, examine and test exotic drugs in 3D, and converse and compete with living merchants and rival captains.

See `VISION.md` for the one-page design overview.

## Play

```bash
npm ci
npm run dev
```

Open http://127.0.0.1:5178. Press **H** at any time for controls.

- **Two UIs:** Switch between **Astrolabe** and **Helm** under **Settings → Interface**, and toggle Light/Dark mode anytime.
- **Quick previews:** `?port=aceh` or `?port=goa` starts an unsaved session in that port.

## Live merchant conversation (optional)

The game works completely offline with local trading, rumors, and 3D examination. To enable live AI merchant conversation, set `OPENAI_API_KEY` in `.env.local` (or Vercel project env vars) and restart Vite. Optional: `MONSOON_MODEL` to override the default model, `MONSOON_PLAY_CODE` to gate access.

## Checks & Builds

- `npm test` — unit & simulation tests
- `npm run build` — build to `dist/`
- `npm run portable` — standalone offline HTML build (`release/Monsoon.html`)
- `npm run test:campaign` — Playwright desktop & phone pass
