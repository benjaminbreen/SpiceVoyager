# Monsoon · The Western Sea

A single-player 3D trading game set in the Indian Ocean in 1679. You are a private merchant with one small ship. You buy and sell in twelve ports from Mozambique Island to Batavia and sail between them with the monsoon.

`DESIGN.md` says what the game is and the rules every change has to fit. `TRIAGE.md` records what was kept, merged and cut on 21 and 22 December 2026, and why. `PORTS.md` has the notes and references for each port. The game before that work is commit `6830423`.

## Play

Run `npm ci` once, then `npm run dev`, and open http://127.0.0.1:5178.

On the title, choose one of three travelers and **Set sail**. Pick a port on the chart and start. With a saved voyage the title also offers **Continue**. The browser keeps one saved voyage.

**H** opens the controls at any time.

## A call in port

1. Walk to the merchant's stall and press **E**. One page shows what the merchant will buy from you, what they sell, what they want carried, what is in your hold and where you can sail.
2. The port's harbour officer takes a share of what you sell as duty. The page says how much before you sell. You can have the cargo landed unseen instead and pay nothing, if the officer's men do not see the boat.
3. Outside nine of the ports there are workshops in the country. Each sells one lot a day at the maker's price. On some calls robbers wait on the road back to the gate, and the workshop's page says so before you buy.
4. **Refit the ship** opens the shipwright. Stores and repairs are on the ship's page (**V**).
5. Go to the pier, board, and choose a passage on the chart.

Dealings raise your standing in a port. A merchant who knows you will write a letter of introduction to a merchant in another port.

Other things in the game: captains who make offers at sea and in port and crew you can take on (**N**), bargaining over a sale by reading the buyer, conversation with merchants and residents, single rare pieces that can be weighed and tested, squalls, the surf at Madras and the bar at Aceh, and fights at sea.

## What is from the record

Roles, offices, goods and practices are meant to come from sources. Prices, rates, odds and timings are the game's own. **History and invention** on the controls page lists what the game cites. The harbour officers' titles and customs rates in `src/cast.js` are all marked unchecked.

## Checks

| Command | What it does |
|---|---|
| `npm test` | The rule tests, about 20 seconds. Includes the checks on screen text, on names and imports, and the pinned counts |
| `npm run test:campaign` | One pass of the game in a real browser at desktop and phone size. Pictures go to `playtests/` |
| `npm run test:browser` | Every browser suite in turn. Give names to run some: `npm run test:browser -- bar helm` |
| `npm run test:build` | Builds the game and checks the built copy |
| `npm run test:portable` | Writes the standalone file and checks that it runs with no network |
| `npm run script` | Prints the words of every screen. `npm run script -- aceh --screen merchant` prints one |

`?port=aceh` in the address starts an unsaved game in that port. Add `&stall=0` to stand at the merchant's stall, `&visit=5` to stand at an inland workshop's door, or `&lookout` for the view from above.

`npm run build` writes `dist`. `npm run portable` writes one standalone file, `release/Monsoon.html`, with the game, fonts, music and pictures inside it. For Vercel the project root is `Monsoon`.

## Interfaces

**Settings → Interface** changes between Windrose, Helm, Calico and Classic. Windrose is the default. Helm keeps the Windrose menus and replaces the instruments at sea. Light and dark are under Settings and on the half-sun button.

## Live conversation

The game works without it. With a key, the words you type to a merchant go to a language model and the reply comes back in their voice.

Use a server-side `OPENAI_API_KEY` in `.env.local` for development, or the same environment variable in the Vercel project. Restart Vite after editing the environment. Use `MONSOON_MODEL` to override `gpt-6-luna` with a compatible Responses API model. Keep secrets out of Vite’s client variables. An optional `MONSOON_PLAY_CODE` prompts players for a separate shared code. Before sharing a paid deployment, protect the preview or set a code and configure project spending limits. The built-in request limits apply per running process.

Sending a line makes one model request. Walking, inspecting, trading at posted prices and passing time make none. A turn sends the words you type, the speaker’s recent exchanges, known evidence, contacts and relevant trade state to OpenAI with storage disabled for the response. Avoid personal information. The browser keeps recent conversations and private notes in local storage. Dialogue and reports can be mistaken. The game validates structured actions and only transfers your goods or silver when you accept. A standalone HTML copy has local trade and examination only.

`npm run test:live` uses the configured key and makes paid requests.

## Art and sound

The new compositions use individual notes and percussion hits from [VS Chamber Orchestra 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) and the [Versilian Community Sample Library](https://github.com/sgossner/VCSL). Both are CC0. The trimmed and tuned samples share one local file, `public/art/instruments.mp3`. The recording credits and source paths are in `public/art/instruments.txt`. The music is an original score for the fictional voyage.

Settings change the interface and the world separately. The five skins are Lacquer & gold, Silk & coral, Vellum & ink, Jade & pearl, and Woodcut. Only Woodcut uses Jacquard 24 for the wordmark and place titles. Choose Cel print for stepped lighting and dark edges or Light graphics to skip reflections and shadow maps. Archivo, Averia Serif Libre, Bodoni Moda, IBM Plex Mono, Jacquard 24 and Teko came from Fontsource. EB Garamond and Bricolage Grotesque serve the Helm interface. Licenses accompany the fonts in `public/art`.

Sand is generated from seeded grain and shell fragments in `sand.js`. The terrain shader adds dampness, ripples and footprints. The old sand image remains in the source art folder and is excluded from the offline build. Imagegen supplied material sheets and a transparent foliage image for other surfaces, including teak, plaster, tile, masonry, grass, clay, rock, cane, linen, madder, ajrak and leaves. The textile patterns are interpretations for this fictional setting. Surface texture coordinates are baked into batched geometry. A shared set of material maps supplies colour and relief. The game makes no calls to an image service.

The people, animation rigs, vessels, animals, port architecture, props, skies, waves and shaders are generated locally from the meshes and functions in `src`. The cinnamon, pearl, cinchona and bezoar illustrations came from `SpiceVoyager/public/wares`. The surf, sand step and goat call came from `YoungDarwin/public/assets/audio`. The step and bleat were transcoded to mono MP3. Libre Caslon Text and its license came from `Jamesiana-principles/assets/static/fonts`. Web Audio plays the instruments and synthesizes the original theme and chimes. Young Darwin's audio ledger credits [the_toilet_guy](https://freesound.org/people/the_toilet_guy/sounds/255153/) for the surf, [launemax](https://freesound.org/people/launemax/sounds/249933/) for the footsteps and [TheKingOfGeeks360](https://freesound.org/people/TheKingOfGeeks360/sounds/825613/) for the goat. Spice Voyager has no top-level license file. The four icons were supplied through the local project and their separate provenance has not been verified.

## Phone graphics

Touch devices with a coarse primary pointer start on Light. If a previous visit saved another preset, select Light in settings. Light adjusts the render resolution during play and simplifies distant people, buildings, foliage and water. It skips the extra reflection and shadow passes. The water and boat still follow the same swells. Turn the phone sideways for more room around the controls.

## Development references

The [Astra example gallery](https://explore.atoms.dev/gallery/gpt-6-3-astra) and [Gemini spaceship demonstration](https://www.youtube.com/watch?v=Edol3PGrQQE) were leads for visual experiments. They do not provide a reproducible performance comparison. More useful practices came from [Codex Modeling Studio](https://developers.openai.com/showcase/codex-modeling-studio) and [OpenAI's frontend testing guide](https://github.com/openai/plugins/blob/main/plugins/build-web-apps/skills/frontend-testing-debugging/SKILL.md). Keep the scene inspectable in development, check changes at real camera angles, and verify gameplay state separately from screenshots.
